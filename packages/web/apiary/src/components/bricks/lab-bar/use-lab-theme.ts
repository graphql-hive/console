import { useLayoutEffect, useSyncExternalStore } from 'react';
import { useAppPick } from '../../../state';

const query = '(prefers-color-scheme: dark)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const systemDark = () => window.matchMedia(query).matches;

/**
 * Sets the page's `data-theme` to the person's theme and appearance while `enabled`, and puts back
 * what was there after. It themes the whole page, so it is for a page that is all Lab.
 */
export const useLabTheme = (enabled: boolean | undefined) => {
  const { theme, appearance } = useAppPick('theme', 'appearance');
  const dark = useSyncExternalStore(subscribe, systemDark, () => false);

  useLayoutEffect(() => {
    if (!enabled) return;
    const scheme = appearance === 'system' ? (dark ? 'dark' : 'light') : appearance;
    const root = document.documentElement;
    const previous = root.getAttribute('data-theme');
    root.setAttribute('data-theme', theme === 'hive' ? scheme : `${theme}-${scheme}`);
    return () => {
      if (previous === null) root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', previous);
    };
  }, [enabled, theme, appearance, dark]);
};
