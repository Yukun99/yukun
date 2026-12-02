import '@/locales/i18n';
import ErrorPanel, { HIDE_MS } from '@/pages/playground/components/error-panel';
import { act, render, screen } from '@testing-library/react';

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('ErrorPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should stay hidden until triggered', () => {
    render(<ErrorPanel trigger={0} />);
    advance(10);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('should pop up on a trigger and hide itself after a few seconds', () => {
    const { rerender } = render(<ErrorPanel trigger={0} />);
    rerender(<ErrorPanel trigger={1} />);
    advance(10);
    expect(screen.getByText('Space is already fully occupied!')).toBeTruthy();
    advance(HIDE_MS);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('should restart the timer on a repeated failure', () => {
    const { rerender } = render(<ErrorPanel trigger={1} />);
    advance(HIDE_MS - 500);
    rerender(<ErrorPanel trigger={2} />);
    advance(HIDE_MS - 500);
    expect(screen.getByRole('alert')).toBeTruthy();
    advance(600);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
