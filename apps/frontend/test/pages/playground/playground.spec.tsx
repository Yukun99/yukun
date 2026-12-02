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

const BIN = { ...RECT, left: 850, right: 1000, width: 150, x: 850 };

const ITEM = { ...RECT, left: 350, top: 250, right: 450, bottom: 350, width: 100, height: 100, x: 350, y: 250 };

const isBinArea = (el: Element, panel: Element) =>
  !el.contains(panel)
  && el.contains(screen.getByText('Section'))
  && !!el.parentElement?.contains(panel);

const rectOf = (el: Element) => {
  const panel = screen.getByTestId('panel');
  if (el === panel) return RECT;
  if (isBinArea(el, panel)) return BIN;
  return ITEM;
};

const fire = (type: string, x: number, y: number) =>
  act(() => {
    window.dispatchEvent(new window.PointerEvent(type, { clientX: x, clientY: y, pointerId: 1 }));
  });

const release = (x: number, y: number) => fire('pointerup', x, y);

const wrappers = () =>
  Array.from(screen.getByTestId('panel').querySelectorAll('button')).map(
    (button) => button.parentElement as HTMLElement,
  );

const grabItem = (x: number, y: number, index = 0) =>
  fireEvent.pointerDown(wrappers()[index].querySelector('button') as HTMLElement, {
    clientX: x,
    clientY: y,
    pointerId: 1,
  });

const dragTo = (x: number, y: number) => {
  fireEvent.pointerDown(screen.getByText('Button'), { clientX: 900, clientY: 10, pointerId: 1 });
  release(x, y);
};

const addButton = () => dragTo(400, 300);

describe('Playground', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return rectOf(this);
    });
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

  it('should cover the catalog with a delete overlay only while dragging', () => {
    render(<Playground />);
    expect(screen.queryByTestId('bin')).toBeNull();
    fireEvent.pointerDown(screen.getByText('Button'), { clientX: 900, clientY: 10, pointerId: 1 });
    expect(screen.getByTestId('bin')).toBeTruthy();
    expect(screen.getByText('Drag component here to delete')).toBeTruthy();
    release(900, 10);
    expect(screen.queryByTestId('bin')).toBeNull();
  });

  it('should move a dropped item and hide the original while dragging', () => {
    render(<Playground />);
    addButton();
    const [wrapper] = wrappers();
    const before = getComputedStyle(wrapper).left;
    grabItem(400, 300);
    expect(screen.getByTestId('bin')).toBeTruthy();
    expect(getComputedStyle(wrapper).visibility).toBe('hidden');
    release(200, 100);
    expect(wrappers()).toHaveLength(1);
    const [moved] = wrappers();
    expect(getComputedStyle(moved).visibility).not.toBe('hidden');
    expect(getComputedStyle(moved).left).not.toBe(before);
  });

  it('should bring a moved item to the front', () => {
    render(<Playground />);
    dragTo(100, 100);
    dragTo(700, 500);
    const [first, second] = wrappers().map((wrapper) => getComputedStyle(wrapper).left);
    grabItem(400, 300, 0);
    release(400, 300);
    const after = wrappers().map((wrapper) => getComputedStyle(wrapper).left);
    expect(after[0]).toBe(second);
    expect(after[1]).not.toBe(first);
  });

  it('should keep a dropped item in place when the drag is cancelled', () => {
    render(<Playground />);
    addButton();
    const before = getComputedStyle(wrappers()[0]).left;
    grabItem(400, 300);
    release(820, 300);
    expect(getComputedStyle(wrappers()[0]).left).toBe(before);
    grabItem(400, 300);
    fire('pointermove', 100, 100);
    fire('pointercancel', 100, 100);
    expect(wrappers()).toHaveLength(1);
    expect(getComputedStyle(wrappers()[0]).left).toBe(before);
    expect(getComputedStyle(wrappers()[0]).visibility).not.toBe('hidden');
  });

  it('should delete a dropped item released over the bin', () => {
    render(<Playground />);
    addButton();
    grabItem(400, 300);
    fire('pointermove', 900, 300);
    release(900, 300);
    expect(wrappers()).toHaveLength(0);
    expect(screen.getByText('Drag a component here')).toBeTruthy();
  });
});
