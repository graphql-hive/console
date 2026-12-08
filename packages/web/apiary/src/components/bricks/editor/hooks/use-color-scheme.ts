import { useEffect, useState, type RefObject } from 'react';

type ColorScheme = 'light' | 'dark';

const read = (element: Element | null): ColorScheme =>
  element?.closest('[data-theme]')?.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

/** The nearest `data-theme` above the element, which the host sets. Light when there is none. */
export const useColorScheme = (ref: RefObject<Element | null>): ColorScheme => {
  const [scheme, setScheme] = useState<ColorScheme>('light');

  useEffect(() => {
    const update = () => setScheme(read(ref.current));
    update();

    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
      subtree: true,
    });
    return () => observer.disconnect();
  }, [ref]);

  return scheme;
};
