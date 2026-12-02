import '@/locales/i18n';
import Panel from '@/pages/playground/components/panel';
import { type Item, NO_EDGES } from '@/pages/playground/utils/items';
import { NO_CAUSES } from '@/pages/playground/utils/layout';
import { fireEvent, render, screen } from '@testing-library/react';
import { type ComponentProps } from 'react';

const items: Item[] = [
  { id: 1, kind: 'section', x: 0.25, y: 0.125, w: 0.5, h: 0.75 },
  { id: 2, kind: 'button', x: 0.5, y: 0.5, parent: 1 },
  { id: 3, kind: 'button', x: 0, y: 1 },
];

const renderPanel = (extra: Partial<ComponentProps<typeof Panel>> = {}) =>
  render(
    <Panel
      items={items}
      active={false}
      causes={NO_CAUSES}
      panelRef={{ current: null }}
      onStart={vi.fn()}
      {...extra}
    />,
  );

const wrappers = () =>
  screen.getAllByRole('button', { hidden: true }).map((button) => button.parentElement as HTMLElement);

describe('Panel', () => {
  it('should render sections at their own size and buttons above them', () => {
    renderPanel();
    const section = screen.getByTestId('section');
    expect(getComputedStyle(section).width).toBe('50%');
    expect(getComputedStyle(section).height).toBe('75%');
    const page = Array.from(screen.getByTestId('page').children);
    const hasButton = page.map((el) => el.querySelector('button') !== null);
    expect(hasButton.lastIndexOf(false)).toBeLessThan(hasButton.indexOf(true));
  });

  it('should show the hint only when empty', () => {
    const { unmount } = renderPanel();
    expect(screen.queryByText('Drag a component here')).toBeNull();
    unmount();
    renderPanel({ items: [] });
    expect(screen.getByText('Drag a component here')).toBeTruthy();
  });

  it('should position buttons against their section or the page', () => {
    renderPanel();
    const [attached, loose] = wrappers();
    expect(getComputedStyle(attached).left).toContain('%');
    expect(getComputedStyle(loose).left).toBe('calc(0 * (100% - 91px))');
  });

  it('should hide the listed items', () => {
    renderPanel({ hidden: [1, 2] });
    expect(getComputedStyle(screen.getByTestId('section')).visibility).toBe('hidden');
    const [attached, loose] = wrappers();
    expect(getComputedStyle(attached).visibility).toBe('hidden');
    expect(getComputedStyle(loose).visibility).not.toBe('hidden');
  });

  it('should start a drag of the grabbed item', () => {
    const onStart = vi.fn();
    renderPanel({ onStart });
    fireEvent.pointerDown(screen.getByTestId('section'));
    expect(onStart).toHaveBeenCalledWith('section', expect.anything(), 1);
    fireEvent.pointerDown(wrappers()[1]);
    expect(onStart).toHaveBeenLastCalledWith('button', expect.anything(), 3);
  });

  it('should tint the strips named by the causes', () => {
    renderPanel({
      causes: {
        page: { ...NO_EDGES, left: true },
        margins: [{ id: 1, sides: { ...NO_EDGES, right: true } }],
        paddings: [{ id: 1, sides: { ...NO_EDGES, top: true } }],
        rings: [3],
      },
    });
    const margin = getComputedStyle(screen.getByTestId('page-margin'));
    expect(margin.borderLeftColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(margin.borderTopColor).toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(screen.getByTestId('margin-strip')).borderRightColor).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
    expect(getComputedStyle(screen.getByTestId('padding-strip')).borderTopColor).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
    expect(screen.getByTestId('ring')).toBeTruthy();
  });

  it('should draw one ring per blocking button', () => {
    renderPanel({ causes: { ...NO_CAUSES, rings: [3, 3] } });
    expect(screen.getAllByTestId('ring')).toHaveLength(1);
  });

  it('should leave the strips and rings of hidden items to the ghost', () => {
    renderPanel({
      hidden: [1, 2],
      causes: {
        ...NO_CAUSES,
        margins: [{ id: 1, sides: { ...NO_EDGES, right: true } }],
        paddings: [{ id: 1, sides: { ...NO_EDGES, top: true } }],
        rings: [2],
      },
    });
    expect(screen.queryByTestId('margin-strip')).toBeNull();
    expect(screen.queryByTestId('padding-strip')).toBeNull();
    expect(screen.queryByTestId('ring')).toBeNull();
  });

  it('should keep a visible button placed in its hidden section', () => {
    const { unmount } = renderPanel();
    const shown = getComputedStyle(wrappers()[0]).left;
    unmount();
    renderPanel({ hidden: [1] });
    expect(getComputedStyle(wrappers()[0]).left).toBe(shown);
  });
});
