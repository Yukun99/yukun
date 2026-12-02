import useDrag from '@/pages/playground/use-drag';
import { type Item, NO_EDGES } from '@/pages/playground/utils/items';
import { act, renderHook } from '@testing-library/react';
import { type PointerEvent } from 'react';

const box = (left: number, right: number, height = 300) => ({
  current: {
    getBoundingClientRect: () => ({
      left,
      top: 0,
      right,
      bottom: height,
      width: right - left,
      height,
    }),
  } as HTMLElement,
});

const panel = box(0, 400);
const tall = box(0, 800, 600);
const bin = box(500, 700);

const FULL: Item[] = [0, 1, 2, 3].map(
  (i): Item => ({ id: i, kind: 'section', x: i / 4, y: 0, w: 0.25, h: 1 }),
);

const placed: Item = { id: 7, kind: 'button', x: 0, y: 0 };

const fire = (type: string, x: number, y: number, pointerId = 1) =>
  act(() => {
    window.dispatchEvent(new window.PointerEvent(type, { clientX: x, clientY: y, pointerId }));
  });

const setup = (items: Item[] = [], button = 0, area = panel) => {
  const onCommit = vi.fn();
  const onFail = vi.fn();
  const hook = renderHook(() => useDrag({ panel: area, bin }, items, { onCommit, onFail }));
  act(() =>
    hook.result.current.start('button', {
      clientX: 5,
      clientY: 6,
      button,
      pointerId: 1,
    } as PointerEvent),
  );
  return { onCommit, onFail, hook };
};

const setupExisting = (
  items: Item[] = [placed],
  kind: 'button' | 'section' = 'button',
  id = 7,
  area = panel,
) => {
  const handlers = setup(items, 2, area);
  const target = { getBoundingClientRect: () => ({ left: 150, top: 100, width: 100, height: 100 }) };
  act(() =>
    handlers.hook.result.current.start(
      kind,
      { clientX: 160, clientY: 110, button: 0, pointerId: 1, currentTarget: target } as never,
      id,
    ),
  );
  return handlers;
};

describe('useDrag', () => {
  it('should track the pointer while dragging', () => {
    const { hook } = setup();
    expect(hook.result.current.drag).toMatchObject({ kind: 'button', x: 5, y: 6 });
    fire('pointermove', 50, 60);
    expect(hook.result.current.drag).toMatchObject({ kind: 'button', x: 50, y: 60 });
  });

  it('should preview the landing rect and the page margins it clamped against', () => {
    const { hook } = setup();
    expect(hook.result.current.drag).toMatchObject({
      ok: true,
      rect: { left: 16, top: 16, width: 91, height: 91 },
      causes: { page: { left: true, top: true, right: false, bottom: false } },
    });
    fire('pointermove', 200, 150);
    expect(hook.result.current.drag?.rect.left).toBe(154.5);
    expect(hook.result.current.drag?.causes.page).toEqual(NO_EDGES);
  });

  it('should follow the pointer freely outside the panel', () => {
    const { hook } = setup();
    fire('pointermove', 600, 150);
    expect(hook.result.current.drag).toMatchObject({
      ok: true,
      rect: { left: 554.5, top: 104.5, width: 91 },
    });
  });

  it('should flag a preview with no space as not ok', () => {
    const { hook } = setup(FULL);
    fire('pointermove', 200, 150);
    expect(hook.result.current.drag?.ok).toBe(false);
  });

  it('should ignore other pointers', () => {
    const { onCommit, hook } = setup();
    fire('pointermove', 50, 60, 2);
    expect(hook.result.current.drag).toMatchObject({ kind: 'button', x: 5, y: 6 });
    fire('pointerup', 200, 150, 2);
    expect(onCommit).not.toHaveBeenCalled();
    expect(hook.result.current.drag).not.toBeNull();
  });

  it('should not start on a non-primary button', () => {
    const { hook } = setup([], 2);
    expect(hook.result.current.drag).toBeNull();
  });

  it('should commit the new item when released inside the panel', () => {
    const { onCommit, onFail, hook } = setup();
    fire('pointerup', 200, 150);
    expect(onCommit).toHaveBeenCalledWith([{ id: 0, kind: 'button', x: 0.5, y: 0.5 }]);
    expect(onFail).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should fail instead of committing when there is no space', () => {
    const { onCommit, onFail, hook } = setup(FULL);
    fire('pointerup', 200, 150);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(hook.result.current.drag).toBeNull();
  });

  it('should cancel when released outside the panel', () => {
    const { onCommit, onFail, hook } = setup();
    fire('pointerup', 450, 150);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onFail).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should cancel on pointercancel', () => {
    const { onCommit, hook } = setup();
    fire('pointercancel', 200, 150);
    expect(onCommit).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should remove its listeners on unmount', () => {
    const { onCommit, hook } = setup();
    hook.unmount();
    fire('pointerup', 200, 150);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('should flag when the pointer is over the bin', () => {
    const { hook } = setup();
    expect(hook.result.current.drag?.over).toBe(false);
    fire('pointermove', 600, 100);
    expect(hook.result.current.drag?.over).toBe(true);
  });

  it('should discard a new item released over the bin', () => {
    const { onCommit, hook } = setup();
    fire('pointerup', 600, 100);
    expect(onCommit).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should keep the grab offset when moving an existing item', () => {
    const { onCommit, hook } = setupExisting();
    expect(hook.result.current.drag).toMatchObject({ id: 7, x: 200, y: 150 });
    fire('pointermove', 100, 100);
    expect(hook.result.current.drag).toMatchObject({ x: 140, y: 140 });
    fire('pointerup', 160, 110);
    expect(onCommit).toHaveBeenCalledWith([{ id: 7, kind: 'button', x: 0.5, y: 0.5 }]);
  });

  it('should exclude the dragged item from its own obstacles', () => {
    const { hook } = setupExisting([{ ...placed, x: 0.5, y: 0.5 }]);
    expect(hook.result.current.drag?.ok).toBe(true);
    expect(hook.result.current.drag?.causes.rings).toEqual([]);
  });

  it('should delete an existing item and its buttons released over the bin', () => {
    const items: Item[] = [
      { id: 1, kind: 'section', x: 0.25, y: 0.125, w: 0.5, h: 0.75 },
      { id: 2, kind: 'button', x: 0.5, y: 0.5, parent: 1 },
      placed,
    ];
    const { onCommit, hook } = setupExisting(items, 'section', 1);
    fire('pointermove', 600, 100);
    expect(hook.result.current.drag?.over).toBe(true);
    fire('pointerup', 600, 100);
    expect(onCommit).toHaveBeenCalledWith([placed]);
  });

  it('should carry the attached buttons of a moved section in the preview', () => {
    const items: Item[] = [
      { id: 1, kind: 'section', x: 0.25, y: 0.125, w: 0.5, h: 0.75 },
      { id: 2, kind: 'button', x: 0.5, y: 0.5, parent: 1 },
    ];
    const { hook } = setupExisting(items, 'section', 1, tall);
    expect(hook.result.current.drag?.kids.map((k) => k.id)).toEqual([2]);
    expect(hook.result.current.drag?.own).toBe(1);
  });

  it('should name the id a new item will get while over the panel', () => {
    const { hook } = setup([placed]);
    fire('pointermove', 200, 150);
    expect(hook.result.current.drag?.own).toBe(8);
    fire('pointermove', 600, 150);
    expect(hook.result.current.drag?.own).toBeUndefined();
  });

  it('should leave an existing item alone when released elsewhere or cancelled', () => {
    const { onCommit, onFail } = setupExisting();
    fire('pointerup', 450, 100);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onFail).not.toHaveBeenCalled();
    const again = setupExisting();
    fire('pointercancel', 600, 100);
    expect(again.onCommit).not.toHaveBeenCalled();
  });

  it('should keep a moved item in place and fail when it has no space', () => {
    const items: Item[] = [...FULL, { id: 7, kind: 'button', x: 0.5, y: 0.5 }];
    const { onCommit, onFail } = setupExisting(items);
    fire('pointerup', 200, 150);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onFail).toHaveBeenCalledTimes(1);
  });
});
