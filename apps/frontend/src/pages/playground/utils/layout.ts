import {
  type ButtonItem,
  type Edges,
  inset,
  inside,
  type Item,
  NO_EDGES,
  type Rect,
  type SectionItem,
  type Size,
} from '@/pages/playground/utils/items';

export type Ctx = { page: Size; margin: number; padding: number; box: number };

export type Point = { x: number; y: number };

export type Placed = { id: number; rect: Rect };

export type Bound = Placed & { parent?: number };

export type Strip = { id: number; sides: Edges };

export type Causes = { page: Edges; margins: Strip[]; paddings: Strip[]; rings: number[] };

export const NO_CAUSES: Causes = { page: NO_EDGES, margins: [], paddings: [], rings: [] };

export type Fit = { ok: boolean; rect: Rect; causes: Causes };

export type Settled = Fit & { parent?: number };

export type Carried = { kept: Placed[]; freed: Placed[]; causes: Causes };

export type Scooped = { taken: Placed[]; causes: Causes };

type Kid = { id: number; x: number; y: number; rect: Rect };

const EPS = 1e-6;

const ALL: Edges = { left: true, top: true, right: true, bottom: true };

const right = (r: Rect) => r.left + r.width;

const bottom = (r: Rect) => r.top + r.height;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const clamp01 = (value: number) => clamp(value, 0, 1);

const overlaps = (a: Rect, b: Rect) =>
  a.left < right(b) - EPS &&
  right(a) > b.left + EPS &&
  a.top < bottom(b) - EPS &&
  bottom(a) > b.top + EPS;

const near = (a: number, b: number) => Math.abs(a - b) < EPS * 10;

const hasEdge = (sides: Edges) => sides.left || sides.top || sides.right || sides.bottom;

const around = (centre: Point, size: Size): Rect => ({
  left: centre.x - size.width / 2,
  top: centre.y - size.height / 2,
  ...size,
});

const centreOf = (r: Rect): Point => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

const overflow = (r: Rect, bounds: Rect): Edges => ({
  left: r.left < bounds.left,
  top: r.top < bounds.top,
  right: right(r) > right(bounds),
  bottom: bottom(r) > bottom(bounds),
});

const pin = (r: Rect, bounds: Rect): Rect => ({
  ...r,
  left: clamp(r.left, bounds.left, Math.max(bounds.left, right(bounds) - r.width)),
  top: clamp(r.top, bounds.top, Math.max(bounds.top, bottom(bounds) - r.height)),
});

const facing = (r: Rect, o: Rect): Edges => {
  const alongY = r.top < bottom(o) - EPS && bottom(r) > o.top + EPS;
  const alongX = r.left < right(o) - EPS && right(r) > o.left + EPS;
  const abutting: Edges = {
    left: alongY && near(right(r), o.left),
    right: alongY && near(r.left, right(o)),
    top: alongX && near(bottom(r), o.top),
    bottom: alongX && near(r.top, bottom(o)),
  };
  if (hasEdge(abutting)) return abutting;
  const a = centreOf(r);
  const b = centreOf(o);
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  if (Math.abs(dx) >= Math.abs(dy)) return { ...NO_EDGES, left: dx < 0, right: dx >= 0 };
  return { ...NO_EDGES, top: dy < 0, bottom: dy >= 0 };
};

const pageRect = (ctx: Ctx): Rect => ({ left: 0, top: 0, ...ctx.page });

export const visibleOf = (rect: Rect, ctx: Ctx) => inset(rect, ctx.margin);

export const contentOf = (rect: Rect, ctx: Ctx) => inset(rect, ctx.margin + ctx.padding);

export const roomFor = (rect: Rect, ctx: Ctx) => {
  const gap = (ctx.margin + ctx.padding) * 2;
  return rect.width - gap >= ctx.box - EPS && rect.height - gap >= ctx.box - EPS;
};

export const sectionSize = (ctx: Ctx): Size => ({
  width: Math.min(ctx.page.width, ctx.page.width / 2 + ctx.margin * 2),
  height: Math.min(ctx.page.height, ctx.page.height / 2 + ctx.margin * 2),
});

export const minSection = (ctx: Ctx) => (ctx.margin + ctx.padding) * 2;

const merge = (a: Causes, b: Causes): Causes => ({
  page: {
    left: a.page.left || b.page.left,
    top: a.page.top || b.page.top,
    right: a.page.right || b.page.right,
    bottom: a.page.bottom || b.page.bottom,
  },
  margins: [...a.margins, ...b.margins],
  paddings: [...a.paddings, ...b.paddings],
  rings: [...a.rings, ...b.rings],
});

export const mergeCauses = merge;

const attachedBox = (ctx: Ctx, section: Rect, x: number, y: number): Rect => {
  const content = contentOf(section, ctx);
  return {
    left: content.left + x * Math.max(0, content.width - ctx.box),
    top: content.top + y * Math.max(0, content.height - ctx.box),
    width: ctx.box,
    height: ctx.box,
  };
};

const backgroundBox = (ctx: Ctx, x: number, y: number): Rect => ({
  left: x * Math.max(0, ctx.page.width - ctx.box),
  top: y * Math.max(0, ctx.page.height - ctx.box),
  width: ctx.box,
  height: ctx.box,
});

export const fractionsIn = (ctx: Ctx, section: Rect, box: Rect) => {
  const content = contentOf(section, ctx);
  const freeX = content.width - ctx.box;
  const freeY = content.height - ctx.box;
  return {
    x: freeX > 0 ? clamp01((box.left - content.left) / freeX) : 0,
    y: freeY > 0 ? clamp01((box.top - content.top) / freeY) : 0,
  };
};

export const fractionsOnPage = (ctx: Ctx, box: Rect) => {
  const freeX = ctx.page.width - ctx.box;
  const freeY = ctx.page.height - ctx.box;
  return {
    x: freeX > 0 ? clamp01(box.left / freeX) : 0,
    y: freeY > 0 ? clamp01(box.top / freeY) : 0,
  };
};

export const sectionRect = (ctx: Ctx, item: Pick<SectionItem, 'x' | 'y' | 'w' | 'h'>): Rect => ({
  left: item.x * ctx.page.width,
  top: item.y * ctx.page.height,
  width: item.w * ctx.page.width,
  height: item.h * ctx.page.height,
});

export const sectionFractions = (ctx: Ctx, rect: Rect) => ({
  x: rect.left / ctx.page.width,
  y: rect.top / ctx.page.height,
  w: rect.width / ctx.page.width,
  h: rect.height / ctx.page.height,
});

export const resolve = (ctx: Ctx, items: Item[]) => {
  const sections: Placed[] = [];
  const buttons: Bound[] = [];
  items.forEach((item) => {
    if (item.kind === 'section') sections.push({ id: item.id, rect: sectionRect(ctx, item) });
  });
  items.forEach((item) => {
    if (item.kind !== 'button') return;
    const host = sections.find((s) => s.id === item.parent);
    buttons.push(
      host
        ? { id: item.id, parent: host.id, rect: attachedBox(ctx, host.rect, item.x, item.y) }
        : { id: item.id, rect: backgroundBox(ctx, item.x, item.y) },
    );
  });
  return { sections, buttons };
};

export const detached = (ctx: Ctx, rect: Rect): Omit<ButtonItem, 'id' | 'kind'> =>
  fractionsOnPage(ctx, rect);

export const attached = (
  ctx: Ctx,
  section: Placed,
  box: Rect,
): Required<Omit<ButtonItem, 'id' | 'kind'>> => ({
  parent: section.id,
  ...fractionsIn(ctx, section.rect, box),
});

type Spot = { ok: boolean; rect: Rect; blockers: Placed[] };

const spot = (raw: Rect, bounds: Rect, obstacles: Placed[]): Spot => {
  const start = pin(raw, bounds);
  const blockers = obstacles.filter((o) => overlaps(start, o.rect));
  if (blockers.length === 0) return { ok: true, rect: start, blockers };
  const minX = bounds.left;
  const maxX = Math.max(minX, right(bounds) - raw.width);
  const minY = bounds.top;
  const maxY = Math.max(minY, bottom(bounds) - raw.height);
  const unique = (values: number[], min: number, max: number) =>
    Array.from(new Set(values.filter((v) => v >= min - EPS && v <= max + EPS)));
  const xs = unique(
    [start.left, minX, maxX, ...obstacles.flatMap((o) => [right(o.rect), o.rect.left - raw.width])],
    minX,
    maxX,
  );
  const ys = unique(
    [start.top, minY, maxY, ...obstacles.flatMap((o) => [bottom(o.rect), o.rect.top - raw.height])],
    minY,
    maxY,
  );
  const found: { rect: Rect | null } = { rect: null };
  let bestCost = Infinity;
  xs.forEach((left) =>
    ys.forEach((top) => {
      const cost = (left - raw.left) ** 2 + (top - raw.top) ** 2;
      if (cost >= bestCost) return;
      const cand = { ...raw, left, top };
      if (obstacles.some((o) => overlaps(cand, o.rect))) return;
      found.rect = cand;
      bestCost = cost;
    }),
  );
  return found.rect ? { ok: true, rect: found.rect, blockers } : { ok: false, rect: start, blockers };
};

const blockCauses = (rect: Rect, blockers: Placed[], isSection: (id: number) => boolean) => {
  const margins: Strip[] = [];
  const rings: number[] = [];
  blockers.forEach((b) => {
    if (isSection(b.id)) margins.push({ id: b.id, sides: facing(rect, b.rect) });
    else rings.push(b.id);
  });
  return { margins, rings };
};

export const fit = (ctx: Ctx, point: Point, others: Placed[]): Fit => {
  const size = sectionSize(ctx);
  const raw = around(point, size);
  const bounds = pageRect(ctx);
  const start = pin(raw, bounds);
  const hit = others.filter((o) => overlaps(start, o.rect));
  const xs = Array.from(
    new Set([
      start.left,
      right(start),
      ...hit.flatMap((o) => [o.rect.left, right(o.rect)]).filter((v) => v > start.left && v < right(start)),
    ]),
  ).sort((a, b) => a - b);
  const ys = Array.from(
    new Set([
      start.top,
      bottom(start),
      ...hit.flatMap((o) => [o.rect.top, bottom(o.rect)]).filter((v) => v > start.top && v < bottom(start)),
    ]),
  ).sort((a, b) => a - b);
  const min = minSection(ctx);
  const found: { rect: Rect | null } = { rect: null };
  let bestKey: [number, number, number] = [-1, -1, -Infinity];
  const better = (key: [number, number, number]) =>
    key[0] !== bestKey[0] ? key[0] > bestKey[0] : key[1] !== bestKey[1] ? key[1] > bestKey[1] : key[2] > bestKey[2];
  xs.forEach((l, i) =>
    xs.slice(i + 1).forEach((r) => {
      if (r - l < min - EPS) return;
      ys.forEach((t, j) =>
        ys.slice(j + 1).forEach((b) => {
          if (b - t < min - EPS) return;
          const cand = { left: l, top: t, width: r - l, height: b - t };
          if (hit.some((o) => overlaps(cand, o.rect))) return;
          const c = centreOf(cand);
          const key: [number, number, number] = [
            inside(point, cand) ? 1 : 0,
            cand.width * cand.height,
            -Math.hypot(c.x - point.x, c.y - point.y),
          ];
          if (!found.rect || better(key)) {
            found.rect = cand;
            bestKey = key;
          }
        }),
      );
    }),
  );
  const rect: Rect = found.rect ?? start;
  const causes: Causes = {
    page: overflow(raw, bounds),
    margins: hit.map((o) => ({ id: o.id, sides: facing(rect, o.rect) })),
    paddings: [],
    rings: [],
  };
  return { ok: found.rect !== null, rect, causes };
};

export const settle = (
  ctx: Ctx,
  point: Point,
  sections: Placed[],
  buttons: Bound[],
): Settled => {
  const raw = around(point, { width: ctx.box, height: ctx.box });
  const host = sections.find((s) => inside(point, visibleOf(s.rect, ctx)) && roomFor(s.rect, ctx));
  if (host) {
    const bounds = contentOf(host.rect, ctx);
    const siblings = buttons.filter((b) => b.parent === host.id);
    const result = spot(raw, bounds, siblings);
    const sides = overflow(raw, bounds);
    return {
      ok: result.ok,
      rect: result.rect,
      parent: host.id,
      causes: {
        page: NO_EDGES,
        margins: [],
        paddings: hasEdge(sides) ? [{ id: host.id, sides }] : [],
        rings: result.blockers.map((b) => b.id),
      },
    };
  }
  const bounds = pageRect(ctx);
  const loose = buttons.filter((b) => b.parent === undefined);
  const ids = new Set(sections.map((s) => s.id));
  const result = spot(raw, bounds, [...sections, ...loose]);
  const { margins, rings } = blockCauses(result.rect, result.blockers, (id) => ids.has(id));
  return {
    ok: result.ok,
    rect: result.rect,
    causes: { page: overflow(raw, bounds), margins, paddings: [], rings },
  };
};

export const carry = (ctx: Ctx, section: Placed, kids: Kid[]): Carried => {
  const kept: Placed[] = [];
  const freed: Placed[] = [];
  const causes: Causes = { ...NO_CAUSES, margins: [], paddings: [], rings: [] };
  if (!roomFor(section.rect, ctx)) {
    if (kids.length) causes.paddings.push({ id: section.id, sides: ALL });
    return { kept, freed: kids.map((k) => ({ id: k.id, rect: k.rect })), causes };
  }
  kids.forEach((kid) => {
    const rect = attachedBox(ctx, section.rect, kid.x, kid.y);
    const blocker = kept.find((k) => overlaps(rect, k.rect));
    if (blocker) {
      freed.push({ id: kid.id, rect: kid.rect });
      causes.rings.push(blocker.id);
    } else kept.push({ id: kid.id, rect });
  });
  return { kept, freed, causes };
};

export const scoop = (
  ctx: Ctx,
  section: Placed,
  attachedNow: Placed[],
  background: Placed[],
): Scooped => {
  const taken: Placed[] = [];
  const causes: Causes = { page: NO_EDGES, margins: [], paddings: [], rings: [] };
  if (!roomFor(section.rect, ctx)) return { taken, causes };
  const visible = visibleOf(section.rect, ctx);
  const content = contentOf(section.rect, ctx);
  background.forEach((b) => {
    if (!inside(centreOf(b.rect), visible)) return;
    const rect = pin(b.rect, content);
    const blocker = [...attachedNow, ...taken].find((o) => overlaps(rect, o.rect));
    if (blocker) {
      causes.rings.push(blocker.id);
      return;
    }
    const sides = overflow(b.rect, content);
    if (hasEdge(sides)) causes.paddings.push({ id: section.id, sides });
    taken.push({ id: b.id, rect });
  });
  return { taken, causes };
};

export const normalize = (ctx: Ctx, items: Item[]): Item[] => {
  if (ctx.page.width <= 0 || ctx.page.height <= 0) return items;
  const { sections, buttons } = resolve(ctx, items);
  const free = new Map<number, Rect>();
  sections.forEach((section) => {
    const kids: Kid[] = [];
    items.forEach((item) => {
      if (item.kind !== 'button' || item.parent !== section.id) return;
      const placed = buttons.find((b) => b.id === item.id);
      if (placed) kids.push({ id: item.id, x: item.x, y: item.y, rect: placed.rect });
    });
    carry(ctx, section, kids).freed.forEach((f) => free.set(f.id, f.rect));
  });
  if (free.size === 0) return items;
  return items.map((item) => {
    const rect = free.get(item.id);
    return rect ? { id: item.id, kind: 'button', ...detached(ctx, rect) } : item;
  });
};
