import { inset, type Size } from '@/pages/playground/utils/items';
import { type RefObject, useLayoutEffect, useState } from 'react';

const usePageSize = (panel: RefObject<HTMLElement | null>, margin: number): Size => {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const read = () => {
      const { width, height } = inset(el.getBoundingClientRect(), margin);
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    };
    read();
    window.addEventListener('resize', read);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    observer?.observe(el);
    return () => {
      window.removeEventListener('resize', read);
      observer?.disconnect();
    };
  }, [panel, margin]);

  return size;
};

export default usePageSize;
