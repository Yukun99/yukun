import '@/locales/i18n';
import DragGhost from '@/pages/playground/components/drag-ghost';
import { type Drag } from '@/pages/playground/use-drag';
import { NO_EDGES } from '@/pages/playground/utils/items';
import { NO_CAUSES } from '@/pages/playground/utils/layout';
import { render, screen } from '@testing-library/react';

const drag = (extra: Partial<Drag> = {}): Drag => ({
  kind: 'button',
  x: 0,
  y: 0,
  over: false,
  ok: true,
  causes: NO_CAUSES,
  kids: [],
  rect: { left: 100, top: 50, width: 91, height: 91 },
  ...extra,
});

describe('DragGhost', () => {
  it('should be drawn at the landing rect', () => {
    render(<DragGhost drag={drag()} />);
    const style = getComputedStyle(screen.getByTestId('drag-ghost'));
    expect(style.left).toBe('100px');
    expect(style.top).toBe('50px');
    expect(style.width).toBe('91px');
    expect(style.height).toBe('91px');
  });

  it('should tint red when there is no space', () => {
    const { rerender } = render(<DragGhost drag={drag()} />);
    const ok = getComputedStyle(screen.getByTestId('drag-ghost')).borderColor;
    rerender(<DragGhost drag={drag({ ok: false })} />);
    expect(getComputedStyle(screen.getByTestId('drag-ghost')).borderColor).not.toBe(ok);
  });

  it('should show the carried buttons of a section', () => {
    const kids = [{ id: 2, rect: { left: 150, top: 100, width: 91, height: 91 } }];
    const rect = { left: 100, top: 50, width: 300, height: 250 };
    render(<DragGhost drag={drag({ kind: 'section', rect, kids })} />);
    const kid = screen.getByTestId('ghost-kid');
    expect(getComputedStyle(kid).left).toBe('34px');
    expect(getComputedStyle(kid).top).toBe('34px');
    expect(kid.querySelectorAll('button')).toHaveLength(1);
  });

  it('should tint its own padding and the rings of its blocking buttons', () => {
    const kids = [{ id: 2, rect: { left: 150, top: 100, width: 91, height: 91 } }];
    const rect = { left: 100, top: 50, width: 300, height: 250 };
    const causes = {
      ...NO_CAUSES,
      paddings: [
        { id: 5, sides: { ...NO_EDGES, left: true } },
        { id: 9, sides: { ...NO_EDGES, top: true } },
      ],
      rings: [2],
    };
    render(<DragGhost drag={drag({ kind: 'section', own: 5, rect, kids, causes })} />);
    const strips = screen.getAllByTestId('padding-strip');
    expect(strips).toHaveLength(1);
    expect(getComputedStyle(strips[0]).borderLeftColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(screen.getByTestId('ghost-kid').querySelector('[data-testid="ring"]')).not.toBeNull();
  });
});
