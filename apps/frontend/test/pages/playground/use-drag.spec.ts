import useDrag from '@/pages/playground/use-drag';
import { act, renderHook } from '@testing-library/react';
import { type PointerEvent } from 'react';

const panel = {
  current: {
    getBoundingClientRect: () => ({
      left: 0,
      top: 0,
      right: 400,
      bottom: 300,
      width: 400,
      height: 300,
    }),
  } as HTMLElement,
};

const fire = (type: string, x: number, y: number, pointerId = 1) =>
  act(() => {
    window.dispatchEvent(new window.PointerEvent(type, { clientX: x, clientY: y, pointerId }));
  });

const setup = (button = 0) => {
  const onDrop = vi.fn();
  const hook = renderHook(() => useDrag(panel, onDrop));
  act(() =>
    hook.result.current.start('button', {
      clientX: 5,
      clientY: 6,
      button,
      pointerId: 1,
    } as PointerEvent),
  );
  return { onDrop, hook };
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
});
