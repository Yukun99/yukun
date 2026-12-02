import '@/locales/i18n';
import Playground from '@/pages/playground/playground';
import { act, fireEvent, render, screen } from '@testing-library/react';

const RECT = {
  left: 0,
  top: 0,
  right: 800,
  bottom: 600,
  width: 800,
  height: 600,
  x: 0,
  y: 0,
  toJSON: () => ({}),
};

const dragTo = (x: number, y: number) => {
  fireEvent.pointerDown(screen.getByText('Button'), { clientX: 900, clientY: 10, pointerId: 1 });
  act(() => {
    window.dispatchEvent(new window.PointerEvent('pointerup', { clientX: x, clientY: y, pointerId: 1 }));
  });
};

describe('Playground', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(RECT);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should show the hint when empty', () => {
    render(<Playground />);
    expect(screen.getByText('Drag a component here')).toBeTruthy();
  });

  it('should add an item when dragged into the panel', () => {
    render(<Playground />);
    dragTo(400, 300);
    expect(screen.queryByText('Drag a component here')).toBeNull();
    expect(screen.getByTestId('panel').querySelectorAll('button')).toHaveLength(1);
  });

  it('should preview the dragged item at its footprint size, centred on the pointer', () => {
    render(<Playground />);
    fireEvent.pointerDown(screen.getByText('Button'), { clientX: 900, clientY: 100, pointerId: 1 });
    const ghost = screen.getByTestId('drag-ghost');
    expect(ghost.querySelectorAll('button')).toHaveLength(1);
    expect(getComputedStyle(ghost).width).toBe('91px');
    expect(getComputedStyle(ghost).left).toBe('854.5px');
    expect(getComputedStyle(ghost).top).toBe('54.5px');
  });

  it('should add nothing when released outside the panel', () => {
    render(<Playground />);
    dragTo(900, 300);
    expect(screen.getByText('Drag a component here')).toBeTruthy();
    expect(screen.getByTestId('panel').querySelectorAll('button')).toHaveLength(0);
  });
});
