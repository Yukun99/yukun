import '@/locales/i18n';
import Bin from '@/pages/playground/components/bin';
import { render, screen } from '@testing-library/react';

describe('Bin', () => {
  it('should show the delete hint', () => {
    render(<Bin over={false} />);
    expect(screen.getByText('Drag component here to delete')).toBeTruthy();
    expect(screen.getByTestId('bin')).toBeTruthy();
  });

  it('should not capture the pointer', () => {
    render(<Bin over />);
    expect(getComputedStyle(screen.getByTestId('bin')).pointerEvents).toBe('none');
  });

  it('should be stronger while the pointer is over it', () => {
    const { rerender } = render(<Bin over={false} />);
    const idle = getComputedStyle(screen.getByTestId('bin')).backgroundColor;
    rerender(<Bin over />);
    expect(getComputedStyle(screen.getByTestId('bin')).backgroundColor).not.toBe(idle);
  });
});
