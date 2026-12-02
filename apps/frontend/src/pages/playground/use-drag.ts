import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import {
  type Edges,
  edgesOf,
  inset,
  type Item,
  type Kind,
  NO_EDGES,
  place,
  type Size,
  sizeOf,
} from '@/pages/playground/utils/items';
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export type Drag = { kind: Kind; x: number; y: number; edges: Edges } & Size;

const useDrag = (
  panel: RefObject<HTMLElement | null>,
  onDrop: (item: Omit<Item, 'id'>) => void,
) => {
  const isMobile = useIsMobile();
  const { margin } = useSpacing();
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const drop = useRef(onDrop);

  useEffect(() => {
    drop.current = onDrop;
  }, [onDrop]);

  useEffect(() => () => stop.current?.(), []);

  const start = useCallback(
    (kind: Kind, e: PointerEvent) => {
      if (e.button !== 0) return;
      stop.current?.();
      const { pointerId } = e;
      const box = panel.current?.getBoundingClientRect();
      const size: Size = box
        ? sizeOf(kind, inset(box, margin), isMobile, margin)
        : { width: 0, height: 0 };
      const at = (x: number, y: number): Drag => {
        const rect = panel.current?.getBoundingClientRect();
        const edges = rect ? edgesOf({ x, y }, size, rect, margin) : NO_EDGES;
        return { kind, x, y, edges, ...size };
      };
      const move = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId === pointerId) setDrag(at(ev.clientX, ev.clientY));
      };
      const end = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const rect = panel.current?.getBoundingClientRect();
        const hit =
          rect &&
          ev.clientX >= rect.left &&
          ev.clientX <= rect.right &&
          ev.clientY >= rect.top &&
          ev.clientY <= rect.bottom;
        if (ev.type === 'pointerup' && rect && hit) {
          const point = { x: ev.clientX, y: ev.clientY };
          const page = inset(rect, margin);
          drop.current({ kind, ...place(point, page, sizeOf(kind, page, isMobile, margin)) });
        }
        stop.current?.();
      };
      const cleanup = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        stop.current = null;
        setDrag(null);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
      stop.current = cleanup;
      setDrag(at(e.clientX, e.clientY));
    },
    [panel, isMobile, margin],
  );

  return { drag, start };
};

export default useDrag;
