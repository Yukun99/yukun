import useIsMobile from '@/common/hooks/use-is-mobile';
import useSpacing from '@/common/hooks/use-spacing';
import { buttonBox, inset, inside, type Item, type Kind, type Rect } from '@/pages/playground/utils/items';
import { type Causes, type Ctx, NO_CAUSES, type Placed } from '@/pages/playground/utils/layout';
import { floating, plan, remove } from '@/pages/playground/utils/plan';
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';

export type Drag = {
  kind: Kind;
  x: number;
  y: number;
  rect: Rect;
  kids: Placed[];
  ok: boolean;
  causes: Causes;
  over: boolean;
  id?: number;
  own?: number;
};

type Pos = { x: number; y: number };

type DragRefs = { panel: RefObject<HTMLElement | null>; bin: RefObject<HTMLElement | null> };

type DragHandlers = { onCommit: (items: Item[]) => void; onFail: () => void };

const shift = (rect: Rect, by: Pos): Rect => ({ ...rect, left: rect.left + by.x, top: rect.top + by.y });

const useDrag = ({ panel, bin }: DragRefs, items: Item[], handlers: DragHandlers) => {
  const isMobile = useIsMobile();
  const { margin, padding } = useSpacing();
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const latest = useRef({ items, handlers });

  useEffect(() => {
    latest.current = { items, handlers };
  }, [items, handlers]);

  useEffect(() => () => stop.current?.(), []);

  const start = useCallback(
    (kind: Kind, e: PointerEvent, id?: number) => {
      if (e.button !== 0) return;
      stop.current?.();
      const { pointerId } = e;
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
      const world = () => {
        const box = panel.current?.getBoundingClientRect();
        if (!box) return null;
        const page = inset(box, margin);
        const ctx: Ctx = {
          page: { width: page.width, height: page.height },
          margin,
          padding,
          box: buttonBox(isMobile),
        };
        return { box, ctx, origin: { x: page.left, y: page.top } };
      };
      const at = (px: number, py: number): Drag => {
        const x = px - offset.x;
        const y = py - offset.y;
        const over = hit(bin, { x: px, y: py });
        const base = { kind, id, x, y, over };
        const w = world();
        if (!w) {
          return { ...base, rect: { left: x, top: y, width: 0, height: 0 }, kids: [], ok: true, causes: NO_CAUSES };
        }
        const point = { x: x - w.origin.x, y: y - w.origin.y };
        const current = latest.current.items;
        if (inside({ x: px, y: py }, w.box)) {
          const p = plan(w.ctx, current, kind, point, id);
          return {
            ...base,
            own: p.id,
            rect: shift(p.rect, w.origin),
            kids: p.kids.map((k) => ({ ...k, rect: shift(k.rect, w.origin) })),
            ok: p.ok,
            causes: p.causes,
          };
        }
        const f = floating(w.ctx, current, kind, point, id);
        return {
          ...base,
          rect: shift(f.rect, w.origin),
          kids: f.kids.map((k) => ({ ...k, rect: shift(k.rect, w.origin) })),
          ok: true,
          causes: NO_CAUSES,
        };
      };
      const move = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId === pointerId) setDrag(at(ev.clientX, ev.clientY));
      };
      const end = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (ev.type === 'pointerup') {
          const raw = { x: ev.clientX, y: ev.clientY };
          const w = world();
          const { items: current, handlers: h } = latest.current;
          if (w && inside(raw, w.box)) {
            const point = { x: raw.x - offset.x - w.origin.x, y: raw.y - offset.y - w.origin.y };
            const p = plan(w.ctx, current, kind, point, id);
            if (p.next) h.onCommit(p.next);
            else h.onFail();
          } else if (id !== undefined && hit(bin, raw)) {
            h.onCommit(remove(current, id));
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
    [panel, bin, isMobile, margin, padding],
  );

  return { drag, start };
};

export default useDrag;
