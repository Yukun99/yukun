import '@/locales/i18n';
import CatalogList from '@/pages/playground/components/catalog-list';
import { fireEvent, render, screen } from '@testing-library/react';

describe('CatalogList', () => {
  it('should list every component', () => {
    render(<CatalogList onStart={vi.fn()} />);
    expect(screen.getByText('Section')).toBeTruthy();
    expect(screen.getByText('Button')).toBeTruthy();
  });

  it('should start a drag of the pressed kind', () => {
    const onStart = vi.fn();
    render(<CatalogList onStart={onStart} />);
    fireEvent.pointerDown(screen.getByText('Button'));
    expect(onStart).toHaveBeenCalledWith('button', expect.anything());
  });
});
