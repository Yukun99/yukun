import { type Item, NO_EDGES, type Rect } from '@/pages/playground/utils/items';
import {
  attached,
  carry,
  type Ctx,
  detached,
  fit,
  fractionsIn,
  fractionsOnPage,
  mergeCauses,
  minSection,
  NO_CAUSES,
  normalize,
  resolve,
  roomFor,
  scoop,
  sectionFractions,
  sectionRect,
  sectionSize,
  settle,
} from '@/pages/playground/utils/layout';

const ctx: Ctx = { page: { width: 400, height: 300 }, margin: 16, padding: 24, box: 91 };

const rect = (left: number, top: number, width: number, height: number): Rect => ({
  left,
  top,
  width,
  height,
});

const sec = (id: number, left: number, top: number, width: number, height: number) => ({
  id,
  rect: rect(left, top, width, height),
});

const btn = (id: number, left: number, top: number, parent?: number) => ({
  id,
  parent,
  rect: rect(left, top, 91, 91),
});

const host = sec(1, 100, 50, 200, 200);

describe('sizes', () => {
  it('should size a default section as half the page plus its margins', () => {
    expect(sectionSize(ctx)).toEqual({ width: 232, height: 182 });
  });

  it('should never exceed the page', () => {
    expect(sectionSize({ ...ctx, page: { width: 20, height: 20 } })).toEqual({
      width: 20,
      height: 20,
    });
  });

  it('should need margin and padding on every side at minimum', () => {
    expect(minSection(ctx)).toBe(80);
  });

  it('should tell whether a section has room for a button', () => {
    expect(roomFor(host.rect, ctx)).toBe(true);
    expect(roomFor(rect(0, 0, 100, 100), ctx)).toBe(false);
  });
});

describe('fit', () => {
  it('should centre the default footprint on the pointer', () => {
    const result = fit(ctx, { x: 200, y: 150 }, []);
    expect(result).toEqual({ ok: true, rect: rect(84, 59, 232, 182), causes: NO_CAUSES });
  });

  it('should clamp into the page and flag the page margins it overflowed', () => {
    const result = fit(ctx, { x: 0, y: 0 }, []);
    expect(result.rect).toEqual(rect(0, 0, 232, 182));
    expect(result.causes.page).toEqual({ ...NO_EDGES, left: true, top: true });
    const far = fit(ctx, { x: 400, y: 300 }, []);
    expect(far.rect).toEqual(rect(168, 118, 232, 182));
    expect(far.causes.page).toEqual({ ...NO_EDGES, right: true, bottom: true });
  });

  it('should shrink to the free space beside one obstacle', () => {
    const result = fit(ctx, { x: 300, y: 150 }, [sec(1, 0, 0, 200, 300)]);
    expect(result.ok).toBe(true);
    expect(result.rect).toEqual(rect(200, 59, 200, 182));
    expect(result.causes.margins).toEqual([{ id: 1, sides: { ...NO_EDGES, right: true } }]);
  });

  it('should shrink between two obstacles', () => {
    const result = fit(ctx, { x: 200, y: 150 }, [sec(1, 0, 0, 100, 300), sec(2, 300, 0, 100, 300)]);
    expect(result.rect).toEqual(rect(100, 59, 200, 182));
    expect(result.causes.margins).toEqual([
      { id: 1, sides: { ...NO_EDGES, right: true } },
      { id: 2, sides: { ...NO_EDGES, left: true } },
    ]);
  });

  it('should keep two neighbours apart by their margins when sitting beside each other', () => {
    const first = fit(ctx, { x: 100, y: 150 }, []);
    const second = fit(ctx, { x: 300, y: 150 }, [{ id: 1, rect: first.rect }]);
    expect(second.rect.left).toBeCloseTo(first.rect.left + first.rect.width);
  });

  it('should prefer the free rectangle that contains the pointer', () => {
    const result = fit(ctx, { x: 50, y: 150 }, [sec(1, 90, 0, 20, 300)]);
    expect(result.rect).toEqual(rect(0, 59, 90, 182));
  });

  it('should fall back to the largest rectangle when the pointer is blocked', () => {
    const result = fit(ctx, { x: 100, y: 150 }, [sec(1, 90, 0, 20, 300)]);
    expect(result.ok).toBe(true);
    expect(result.rect.left).toBeGreaterThanOrEqual(110);
  });

  it('should ignore obstacles outside the default footprint', () => {
    const result = fit(ctx, { x: 100, y: 150 }, [sec(1, 350, 0, 50, 300)]);
    expect(result.rect).toEqual(rect(0, 59, 232, 182));
    expect(result.causes.margins).toEqual([]);
  });

  it('should fail when the free space is below the minimum', () => {
    const result = fit(ctx, { x: 185, y: 150 }, [sec(1, 0, 0, 150, 300), sec(2, 220, 0, 180, 300)]);
    expect(result.ok).toBe(false);
    expect(result.causes.margins).toHaveLength(2);
  });

  it('should fit exactly the minimum', () => {
    const result = fit(ctx, { x: 190, y: 150 }, [sec(1, 0, 0, 150, 300), sec(2, 230, 0, 170, 300)]);
    expect(result.ok).toBe(true);
    expect(result.rect.width).toBeCloseTo(80);
  });

  it('should fail when the page is full', () => {
    expect(fit(ctx, { x: 200, y: 150 }, [sec(1, 0, 0, 400, 300)]).ok).toBe(false);
  });
});

describe('settle', () => {
  it('should leave a free background button where it lands', () => {
    const result = settle(ctx, { x: 50, y: 150 }, [host], []);
    expect(result).toMatchObject({ ok: true, rect: rect(4.5, 104.5, 91, 91) });
    expect(result.parent).toBeUndefined();
  });

  it('should attach a button whose centre is in a section visible box', () => {
    const result = settle(ctx, { x: 200, y: 150 }, [host], []);
    expect(result).toMatchObject({ ok: true, parent: 1, rect: rect(154.5, 104.5, 91, 91) });
    expect(result.causes.paddings).toEqual([]);
  });

  it('should clamp inside the padding and flag the padding strip', () => {
    const result = settle(ctx, { x: 130, y: 150 }, [host], []);
    expect(result.parent).toBe(1);
    expect(result.rect.left).toBe(140);
    expect(result.causes.paddings).toEqual([{ id: 1, sides: { ...NO_EDGES, left: true } }]);
  });

  it('should push a background button out of a footprint, margin included', () => {
    const result = settle(ctx, { x: 110, y: 150 }, [host], []);
    expect(result.parent).toBeUndefined();
    expect(result.rect).toEqual(rect(9, 104.5, 91, 91));
    expect(result.causes.margins).toEqual([{ id: 1, sides: { ...NO_EDGES, left: true } }]);
  });

  it('should clamp a background button to the page', () => {
    const result = settle(ctx, { x: 0, y: 0 }, [host], []);
    expect(result.rect).toEqual(rect(0, 0, 91, 91));
    expect(result.causes.page).toEqual({ ...NO_EDGES, left: true, top: true });
  });

  it('should push a background button off another background button', () => {
    const result = settle(ctx, { x: 50, y: 150 }, [host], [btn(2, 4.5, 104.5)]);
    expect(result.ok).toBe(true);
    expect(Math.abs(result.rect.top - 104.5)).toBeCloseTo(91);
    expect(result.causes.rings).toEqual([2]);
  });

  it('should not collide with a sibling inside a section', () => {
    const result = settle(ctx, { x: 150, y: 150 }, [host], [btn(3, 200, 90, 1)]);
    expect(result.parent).toBe(1);
    expect(result.ok).toBe(false);
    expect(result.causes.rings).toEqual([3]);
  });

  it('should ignore buttons attached elsewhere when settling in the background', () => {
    const result = settle(ctx, { x: 50, y: 150 }, [host], [btn(3, 4.5, 104.5, 1)]);
    expect(result.rect).toEqual(rect(4.5, 104.5, 91, 91));
  });

  it('should treat a section without room as background', () => {
    const result = settle(ctx, { x: 50, y: 50 }, [sec(5, 0, 0, 100, 100)], []);
    expect(result.parent).toBeUndefined();
    expect(result.ok).toBe(true);
    expect(result.causes.margins.map((m) => m.id)).toEqual([5]);
  });

  it('should fail when no free spot exists', () => {
    const wall = [0, 1, 2, 3].map((i) => sec(i + 1, i * 100, 0, 100, 300));
    const result = settle(ctx, { x: 150, y: 150 }, wall, []);
    expect(result.ok).toBe(false);
    expect(result.causes.margins.length).toBeGreaterThan(0);
  });
});

describe('carry', () => {
  const kid = (id: number, x: number, y: number) => ({ id, x, y, rect: rect(0, 0, 91, 91) });

  it('should keep a button at its relative offset', () => {
    const result = carry(ctx, host, [kid(2, 0.5, 0.5)]);
    expect(result.kept).toEqual([{ id: 2, rect: rect(154.5, 104.5, 91, 91) }]);
    expect(result.freed).toEqual([]);
  });

  it('should rescale offsets with the content box', () => {
    const result = carry(ctx, sec(1, 0, 0, 300, 300), [kid(2, 0.5, 0.5)]);
    expect(result.kept[0].rect).toEqual(rect(104.5, 104.5, 91, 91));
  });

  it('should free every button when the content box gets too small', () => {
    const result = carry(ctx, sec(1, 0, 0, 100, 100), [kid(2, 0.5, 0.5)]);
    expect(result.kept).toEqual([]);
    expect(result.freed).toEqual([{ id: 2, rect: rect(0, 0, 91, 91) }]);
    expect(result.causes.paddings).toEqual([
      { id: 1, sides: { left: true, top: true, right: true, bottom: true } },
    ]);
  });

  it('should free a button that collides with a sibling after the rescale', () => {
    const result = carry(ctx, host, [kid(2, 0, 0), kid(3, 0.1, 0)]);
    expect(result.kept.map((k) => k.id)).toEqual([2]);
    expect(result.freed.map((k) => k.id)).toEqual([3]);
    expect(result.causes.rings).toEqual([2]);
  });
});

describe('scoop', () => {
  it('should attach a background button whose centre is inside, nudged into the content box', () => {
    const result = scoop(ctx, host, [], [btn(7, 130, 100)]);
    expect(result.taken).toEqual([{ id: 7, rect: rect(140, 100, 91, 91) }]);
    expect(result.causes.paddings).toEqual([{ id: 1, sides: { ...NO_EDGES, left: true } }]);
  });

  it('should leave a button whose centre is outside', () => {
    expect(scoop(ctx, host, [], [btn(7, -20, 0)]).taken).toEqual([]);
  });

  it('should leave buttons alone when the section has no room', () => {
    const small = sec(1, 0, 0, 100, 100);
    expect(scoop(ctx, small, [], [btn(7, 4.5, 4.5)]).taken).toEqual([]);
  });

  it('should leave a button that would collide with a sibling', () => {
    const result = scoop(ctx, host, [btn(3, 140, 100, 1)], [btn(7, 130, 100)]);
    expect(result.taken).toEqual([]);
    expect(result.causes.rings).toEqual([3]);
  });

  it('should not stack two scooped buttons', () => {
    const result = scoop(ctx, host, [], [btn(7, 150, 100), btn(8, 160, 100)]);
    expect(result.taken.map((t) => t.id)).toEqual([7]);
  });
});

describe('resolve and fractions', () => {
  const items: Item[] = [
    { id: 1, kind: 'section', x: 0.25, y: 0.125, w: 0.5, h: 0.75 },
    { id: 2, kind: 'button', x: 0.5, y: 0.5, parent: 1 },
    { id: 3, kind: 'button', x: 0, y: 1 },
  ];

  it('should turn items into page pixels', () => {
    const { sections, buttons } = resolve(ctx, items);
    expect(sections).toEqual([{ id: 1, rect: rect(100, 37.5, 200, 225) }]);
    expect(buttons).toEqual([
      { id: 2, parent: 1, rect: rect(154.5, 104.5, 91, 91) },
      { id: 3, rect: rect(0, 209, 91, 91) },
    ]);
  });

  it('should treat a button with a missing parent as background', () => {
    const { buttons } = resolve(ctx, [{ id: 3, kind: 'button', x: 1, y: 0, parent: 9 }]);
    expect(buttons).toEqual([{ id: 3, rect: rect(309, 0, 91, 91) }]);
  });

  it('should round-trip section and button fractions', () => {
    const r = sectionRect(ctx, items[0] as never);
    expect(sectionFractions(ctx, r)).toEqual({ x: 0.25, y: 0.125, w: 0.5, h: 0.75 });
    expect(fractionsOnPage(ctx, rect(309, 209, 91, 91))).toEqual({ x: 1, y: 1 });
    expect(fractionsIn(ctx, host.rect, rect(154.5, 104.5, 91, 91))).toEqual({ x: 0.5, y: 0.5 });
    expect(detached(ctx, rect(0, 0, 91, 91))).toEqual({ x: 0, y: 0 });
    expect(attached(ctx, host, rect(140, 90, 91, 91))).toEqual({ parent: 1, x: 0, y: 0 });
  });

  it('should merge causes', () => {
    const merged = mergeCauses(
      { ...NO_CAUSES, page: { ...NO_EDGES, left: true }, rings: [1] },
      { ...NO_CAUSES, page: { ...NO_EDGES, top: true }, rings: [2] },
    );
    expect(merged.page).toEqual({ ...NO_EDGES, left: true, top: true });
    expect(merged.rings).toEqual([1, 2]);
  });
});

describe('normalize', () => {
  const items: Item[] = [
    { id: 1, kind: 'section', x: 0.25, y: 0.125, w: 0.5, h: 0.75 },
    { id: 2, kind: 'button', x: 0.5, y: 0.5, parent: 1 },
  ];

  it('should return the same items when everything still fits', () => {
    expect(normalize(ctx, items)).toBe(items);
  });

  it('should do nothing before the page is measured', () => {
    expect(normalize({ ...ctx, page: { width: 0, height: 0 } }, items)).toBe(items);
  });

  it('should detach a button when the page shrinks below it', () => {
    const small: Ctx = { ...ctx, page: { width: 200, height: 300 } };
    const [section, button] = normalize(small, items);
    expect(section).toEqual(items[0]);
    expect(button).toMatchObject({ id: 2, kind: 'button' });
    expect(button).not.toHaveProperty('parent', 1);
    expect(button.x).toBeCloseTo(90 / 109);
    expect(button.y).toBeCloseTo(104.5 / 209);
  });
});
