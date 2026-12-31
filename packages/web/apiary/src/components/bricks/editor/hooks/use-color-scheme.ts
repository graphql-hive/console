import { useLayoutEffect, useState, type RefObject } from 'react';

type ColorScheme = 'light' | 'dark';

// `dark` is Hive's dark, and a theme's dark is `<theme>-dark`.
const read = (element: Element | null): ColorScheme =>
  /(^|-)dark$/.test(element?.closest('[data-theme]')?.getAttribute('data-theme') ?? '')
    ? 'dark'
    : 'light';

/** The nearest `data-theme` above the element, which the host sets. Light when there is none. */
export const useColorScheme = (ref: RefObject<Element | null>): ColorScheme => {
  const [scheme, setScheme] = useState<ColorScheme>('light');

  // Read before the first paint, so a dark host never sees a light editor first.
  useLayoutEffect(() => {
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
