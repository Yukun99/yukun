import { type Item } from '@/pages/playground/utils/items';
import { type Ctx } from '@/pages/playground/utils/layout';
import { floating, plan, remove } from '@/pages/playground/utils/plan';

const ctx: Ctx = { page: { width: 400, height: 300 }, margin: 16, padding: 24, box: 91 };

const section: Item = { id: 1, kind: 'section', x: 0.25, y: 0.125, w: 0.5, h: 0.75 };

const inner: Item = { id: 2, kind: 'button', x: 0.5, y: 0.5, parent: 1 };

describe('plan', () => {
  it('should drop a section at the default size with the next id', () => {
    const result = plan(ctx, [], 'section', { x: 200, y: 150 });
    expect(result.ok).toBe(true);
    expect(result.next).toHaveLength(1);
    expect(result.next?.[0]).toMatchObject({ id: 0, kind: 'section' });
    expect(result.next?.[0]).toHaveProperty('w', 0.58);
  });

  it('should fail a section drop when the page is full', () => {
    const full: Item[] = [{ id: 0, kind: 'section', x: 0, y: 0, w: 1, h: 1 }];
    const result = plan(ctx, full, 'section', { x: 200, y: 150 });
    expect(result).toMatchObject({ ok: false, next: null });
  });

  it('should attach a dropped button to the section under it', () => {
    const result = plan(ctx, [section], 'button', { x: 200, y: 150 });
    expect(result.next?.[1]).toMatchObject({ id: 2, kind: 'button', parent: 1 });
  });

  it('should drop a background button with page fractions', () => {
    const result = plan(ctx, [], 'button', { x: 50, y: 150 });
    const button = result.next?.[0];
    expect(button).toMatchObject({ kind: 'button' });
    expect(button).not.toHaveProperty('parent');
  });

  it('should fail a button drop with no free spot', () => {
    const wall = [0, 1, 2, 3].map(
      (i): Item => ({ id: i, kind: 'section', x: i / 4, y: 0, w: 0.25, h: 1 }),
    );
    expect(plan(ctx, wall, 'button', { x: 150, y: 150 })).toMatchObject({ ok: false, next: null });
  });

  it('should exclude the dragged button from its own obstacles and move it to the end', () => {
    const items: Item[] = [
      { id: 5, kind: 'button', x: 0, y: 0 },
      { id: 6, kind: 'button', x: 1, y: 1 },
    ];
    const result = plan(ctx, items, 'button', { x: 45.5, y: 45.5 }, 5);
    expect(result.ok).toBe(true);
    expect(result.next?.map((it) => it.id)).toEqual([6, 5]);
  });

  it('should carry attached buttons when a section moves', () => {
    const result = plan(ctx, [section, inner], 'section', { x: 200, y: 150 }, 1);
    expect(result.ok).toBe(true);
    expect(result.kids.map((k) => k.id)).toEqual([2]);
    expect(result.next).toContainEqual(inner);
  });

  it('should free carried buttons that no longer fit', () => {
    const wall: Item = { id: 9, kind: 'section', x: 0, y: 0, w: 0.5, h: 1 };
    const result = plan(ctx, [wall, section, inner], 'section', { x: 200, y: 150 }, 1);
    expect(result.ok).toBe(true);
    expect(result.kids).toEqual([]);
    const moved = result.next?.find((it) => it.id === 2);
    expect(moved).toMatchObject({ kind: 'button' });
    expect(moved).not.toHaveProperty('parent');
  });

  it('should scoop background buttons under a landing section', () => {
    const loose: Item = { id: 3, kind: 'button', x: 0.5, y: 0.5 };
    const result = plan(ctx, [loose], 'section', { x: 200, y: 150 });
    expect(result.next?.find((it) => it.id === 3)).toMatchObject({ parent: 4 });
    expect(result.id).toBe(4);
    expect(result.kids.map((k) => k.id)).toEqual([3]);
  });

  it('should keep a button attached when it is freed by a collision and scooped back', () => {
    const wide: Ctx = { ...ctx, page: { width: 2000, height: 800 } };
    const items: Item[] = [
      { id: 1, kind: 'section', x: 0, y: 0, w: 1, h: 1 },
      { id: 2, kind: 'button', x: 0, y: 0, parent: 1 },
      { id: 3, kind: 'button', x: 0.08, y: 0, parent: 1 },
    ];
    const result = plan(wide, items, 'section', { x: 516, y: 216 }, 1);
    expect(result.ok).toBe(true);
    expect(result.kids.map((k) => k.id)).toEqual([2, 3]);
    expect(result.next?.find((it) => it.id === 3)).toMatchObject({ parent: 1 });
  });
});

describe('remove', () => {
  it('should delete an item and its attached buttons', () => {
    const other: Item = { id: 3, kind: 'button', x: 0, y: 0 };
    expect(remove([section, inner, other], 1)).toEqual([other]);
    expect(remove([section, inner, other], 3)).toEqual([section, inner]);
  });
});

describe('floating', () => {
  it('should centre a button on the pointer', () => {
    expect(floating(ctx, [], 'button', { x: 100, y: 100 }).rect).toEqual({
      left: 54.5,
      top: 54.5,
      width: 91,
      height: 91,
    });
  });

  it('should show the carried buttons of a moved section', () => {
    const result = floating(ctx, [section, inner], 'section', { x: 200, y: 150 }, 1);
    expect(result.rect.width).toBe(232);
    expect(result.kids.map((k) => k.id)).toEqual([2]);
  });
});
