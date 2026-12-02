import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import {
  type Edges,
  edgesOf,
  inset,
  inside,
  type Item,
  type Kind,
  NO_EDGES,
  place,
  type Size,
  sizeOf,
} from '@/pages/playground/utils/items';
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export type Drag = {
  kind: Kind;
  x: number;
  y: number;
  edges: Edges;
  over: boolean;
  id?: number;
} & Size;

type Pos = { x: number; y: number };

type DragRefs = { panel: RefObject<HTMLElement | null>; bin: RefObject<HTMLElement | null> };

type DragHandlers = {
  onDrop: (item: Omit<Item, 'id'>) => void;
  onMove: (id: number, pos: Pos) => void;
  onDelete: (id: number) => void;
};

const useDrag = ({ panel, bin }: DragRefs, handlers: DragHandlers) => {
  const isMobile = useIsMobile();
  const { margin } = useSpacing();
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const latest = useRef(handlers);

  useEffect(() => {
    latest.current = handlers;
  }, [handlers]);

  useEffect(() => () => stop.current?.(), []);

  const start = useCallback(
    (kind: Kind, e: PointerEvent, id?: number) => {
      if (e.button !== 0) return;
      stop.current?.();
      const { pointerId } = e;
      const box = panel.current?.getBoundingClientRect();
      const size: Size = box
        ? sizeOf(kind, inset(box, margin), isMobile, margin)
        : { width: 0, height: 0 };
      const grab = id === undefined ? undefined : e.currentTarget.getBoundingClientRect();
      const offset: Pos = grab
        ? {
            x: e.clientX - (grab.left + grab.width / 2),
            y: e.clientY - (grab.top + grab.height / 2),
          }
        : { x: 0, y: 0 };
      const hit = (ref: RefObject<HTMLElement | null>, point: Pos) => {
        const rect = ref.current?.getBoundingClientRect();
        return !!rect && inside(point, rect);
      };
      const at = (px: number, py: number): Drag => {
        const x = px - offset.x;
        const y = py - offset.y;
        const rect = panel.current?.getBoundingClientRect();
        const edges = rect ? edgesOf({ x, y }, size, rect, margin) : NO_EDGES;
        return { kind, id, x, y, edges, over: hit(bin, { x: px, y: py }), ...size };
      };
      const move = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId === pointerId) setDrag(at(ev.clientX, ev.clientY));
      };
      const end = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (ev.type === 'pointerup') {
          const raw = { x: ev.clientX, y: ev.clientY };
          const rect = panel.current?.getBoundingClientRect();
          if (rect && inside(raw, rect)) {
            const page = inset(rect, margin);
            const pos = place(
              { x: raw.x - offset.x, y: raw.y - offset.y },
              page,
              sizeOf(kind, page, isMobile, margin),
            );
            if (id === undefined) latest.current.onDrop({ kind, ...pos });
            else latest.current.onMove(id, pos);
          } else if (id !== undefined && hit(bin, raw)) {
            latest.current.onDelete(id);
          }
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
    [panel, bin, isMobile, margin],
  );

  return { drag, start };
};

export default useDrag;
