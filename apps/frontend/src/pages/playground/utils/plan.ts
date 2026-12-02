import { type Item, type Kind, type Rect } from '@/pages/playground/utils/items';
import {
  attached,
  type Bound,
  carry,
  type Causes,
  type Ctx,
  detached,
  fit,
  mergeCauses,
  type Placed,
  type Point,
  resolve,
  scoop,
  sectionFractions,
  sectionSize,
  settle,
} from '@/pages/playground/utils/layout';

export type Plan = {
  id: number;
  ok: boolean;
  rect: Rect;
  kids: Placed[];
  causes: Causes;
  next: Item[] | null;
};

export const remove = (items: Item[], id: number): Item[] =>
  items.filter((it) => it.id !== id && !(it.kind === 'button' && it.parent === id));

const nextId = (items: Item[]) => items.reduce((max, it) => Math.max(max, it.id), -1) + 1;

const kidsOf = (items: Item[], buttons: Bound[], id?: number) =>
  buttons
    .filter((b) => id !== undefined && b.parent === id)
    .map((b) => {
      const item = items.find((it) => it.id === b.id);
      return { id: b.id, rect: b.rect, x: item?.x ?? 0, y: item?.y ?? 0 };
    });

const planSection = (ctx: Ctx, items: Item[], point: Point, id?: number): Plan => {
  const { sections, buttons } = resolve(ctx, items);
  const found = fit(ctx, point, sections.filter((s) => s.id !== id));
  const own = id ?? nextId(items);
  const section: Placed = { id: own, rect: found.rect };
  const moved = carry(ctx, section, kidsOf(items, buttons, id));
  if (!found.ok) {
    return { id: own, ok: false, rect: found.rect, kids: moved.kept, causes: found.causes, next: null };
  }
  const loose = [...buttons.filter((b) => b.parent === undefined), ...moved.freed];
  const taken = scoop(ctx, section, moved.kept, loose);
  const causes = mergeCauses(mergeCauses(found.causes, moved.causes), taken.causes);
  const freed = new Map(moved.freed.map((f) => [f.id, f.rect]));
  const grabbed = new Map(taken.taken.map((t) => [t.id, t.rect]));
  const rest = items
    .filter((it) => it.id !== id)
    .map((it): Item => {
      if (it.kind !== 'button') return it;
      const grab = grabbed.get(it.id);
      if (grab) return { id: it.id, kind: 'button', ...attached(ctx, section, grab) };
      const free = freed.get(it.id);
      return free ? { id: it.id, kind: 'button', ...detached(ctx, free) } : it;
    });
  const next: Item[] = [...rest, { id: own, kind: 'section', ...sectionFractions(ctx, found.rect) }];
  const kids = [...moved.kept, ...taken.taken.map(({ id: kid, rect }) => ({ id: kid, rect }))];
  return { id: own, ok: true, rect: found.rect, kids, causes, next };
};

const planButton = (ctx: Ctx, items: Item[], point: Point, id?: number): Plan => {
  const { sections, buttons } = resolve(ctx, items);
  const result = settle(
    ctx,
    point,
    sections,
    buttons.filter((b) => b.id !== id),
  );
  const own = id ?? nextId(items);
  if (!result.ok) {
    return { id: own, ok: false, rect: result.rect, kids: [], causes: result.causes, next: null };
  }
  const host = sections.find((s) => s.id === result.parent);
  const pos = host ? attached(ctx, host, result.rect) : detached(ctx, result.rect);
  const next: Item[] = [...items.filter((it) => it.id !== id), { id: own, kind: 'button', ...pos }];
  return { id: own, ok: true, rect: result.rect, kids: [], causes: result.causes, next };
};

export const plan = (ctx: Ctx, items: Item[], kind: Kind, point: Point, id?: number): Plan =>
  kind === 'section' ? planSection(ctx, items, point, id) : planButton(ctx, items, point, id);

export const floating = (ctx: Ctx, items: Item[], kind: Kind, point: Point, id?: number) => {
  if (kind === 'button') {
    const half = ctx.box / 2;
    const rect = { left: point.x - half, top: point.y - half, width: ctx.box, height: ctx.box };
    return { rect, kids: [] as Placed[] };
  }
  const size = sectionSize(ctx);
  const rect = { left: point.x - size.width / 2, top: point.y - size.height / 2, ...size };
  const { buttons } = resolve(ctx, items);
  return { rect, kids: carry(ctx, { id: id ?? -1, rect }, kidsOf(items, buttons, id)).kept };
};
