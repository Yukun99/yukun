import useDrag from '@/pages/playground/use-drag';
import { act, renderHook } from '@testing-library/react';
import { type PointerEvent } from 'react';

const box = (left: number, right: number) => ({
  current: {
    getBoundingClientRect: () => ({
      left,
      top: 0,
      right,
      bottom: 300,
      width: right - left,
      height: 300,
    }),
  } as HTMLElement,
});

const panel = box(0, 400);
const bin = box(500, 700);

const fire = (type: string, x: number, y: number, pointerId = 1) =>
  act(() => {
    window.dispatchEvent(new window.PointerEvent(type, { clientX: x, clientY: y, pointerId }));
  });

const setup = (button = 0) => {
  const onDrop = vi.fn();
  const onMove = vi.fn();
  const onDelete = vi.fn();
  const hook = renderHook(() => useDrag({ panel, bin }, { onDrop, onMove, onDelete }));
  act(() =>
    hook.result.current.start('button', {
      clientX: 5,
      clientY: 6,
      button,
      pointerId: 1,
    } as PointerEvent),
  );
  return { onDrop, onMove, onDelete, hook };
};

const setupExisting = () => {
  const handlers = setup(2);
  const target = { getBoundingClientRect: () => ({ left: 150, top: 100, width: 100, height: 100 }) };
  act(() =>
    handlers.hook.result.current.start(
      'button',
      { clientX: 160, clientY: 110, button: 0, pointerId: 1, currentTarget: target } as never,
      7,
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

  it('should carry the footprint and the page margins it overlaps', () => {
    const { hook } = setup();
    expect(hook.result.current.drag).toMatchObject({
      width: 91,
      height: 91,
      edges: { left: true, top: true, right: false, bottom: false },
    });
    fire('pointermove', 200, 150);
    expect(hook.result.current.drag?.edges).toEqual({
      left: false,
      top: false,
      right: false,
      bottom: false,
    });
  });

  it('should ignore other pointers', () => {
    const { onDrop, hook } = setup();
    fire('pointermove', 50, 60, 2);
    expect(hook.result.current.drag).toMatchObject({ kind: 'button', x: 5, y: 6 });
    fire('pointerup', 200, 150, 2);
    expect(onDrop).not.toHaveBeenCalled();
    expect(hook.result.current.drag).not.toBeNull();
  });

  it('should not start on a non-primary button', () => {
    const { hook } = setup(2);
    expect(hook.result.current.drag).toBeNull();
  });

  it('should drop an item when released inside the panel', () => {
    const { onDrop, hook } = setup();
    fire('pointerup', 200, 150);
    expect(onDrop).toHaveBeenCalledWith({ kind: 'button', x: 0.5, y: 0.5 });
    expect(hook.result.current.drag).toBeNull();
  });

  it('should cancel when released outside the panel', () => {
    const { onDrop, hook } = setup();
    fire('pointerup', 600, 150);
    expect(onDrop).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should cancel on pointercancel', () => {
    const { onDrop, hook } = setup();
    fire('pointercancel', 200, 150);
    expect(onDrop).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should remove its listeners on unmount', () => {
    const { onDrop, hook } = setup();
    hook.unmount();
    fire('pointerup', 200, 150);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it('should flag when the pointer is over the bin', () => {
    const { hook } = setup();
    expect(hook.result.current.drag?.over).toBe(false);
    fire('pointermove', 600, 100);
    expect(hook.result.current.drag?.over).toBe(true);
  });

  it('should discard a new item released over the bin', () => {
    const { onDrop, onDelete, hook } = setup();
    fire('pointerup', 600, 100);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
    expect(hook.result.current.drag).toBeNull();
  });

  it('should keep the grab offset when moving an existing item', () => {
    const { onDrop, onMove, hook } = setupExisting();
    expect(hook.result.current.drag).toMatchObject({ id: 7, x: 200, y: 150 });
    fire('pointermove', 100, 100);
    expect(hook.result.current.drag).toMatchObject({ x: 140, y: 140 });
    fire('pointerup', 160, 110);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onMove).toHaveBeenCalledWith(7, { x: 0.5, y: 0.5 });
  });

  it('should delete an existing item released over the bin', () => {
    const { onDelete, onMove, hook } = setupExisting();
    fire('pointermove', 600, 100);
    expect(hook.result.current.drag?.over).toBe(true);
    fire('pointerup', 600, 100);
    expect(onDelete).toHaveBeenCalledWith(7);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('should leave an existing item alone when released elsewhere or cancelled', () => {
    const { onDelete, onMove } = setupExisting();
    fire('pointerup', 450, 100);
    expect(onDelete).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
    const again = setupExisting();
    fire('pointercancel', 600, 100);
    expect(again.onDelete).not.toHaveBeenCalled();
    expect(again.onMove).not.toHaveBeenCalled();
  });
});
