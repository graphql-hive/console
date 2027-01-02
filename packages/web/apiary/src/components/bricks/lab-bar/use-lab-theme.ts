import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { loadTheme } from '@graphql-hive/design-tokens';
import { useAppPick } from '../../../state';
import type { LabTheme } from '../../../store';

const query = '(prefers-color-scheme: dark)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const systemDark = () => window.matchMedia(query).matches;

/**
 * Sets the page's `data-theme` to the person's theme and appearance while any theme is `offered`,
 * and puts back what was there after. It themes the whole page, so it is for a page that is all
 * Lab. A saved theme that is not offered is never applied: the first one offered takes its place.
 */
export const useLabTheme = (offered: readonly LabTheme[]) => {
  const { theme: saved, appearance, setThemeSettings } = useAppPick(
    'theme',
    'appearance',
    'setThemeSettings',
  );
  const enabled = offered.length > 0;
  const theme = offered.includes(saved) ? saved : (offered[0] ?? saved);
  const dark = useSyncExternalStore(subscribe, systemDark, () => false);
  const scheme = appearance === 'system' ? (dark ? 'dark' : 'light') : appearance;

  useLayoutEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    const previous = root.getAttribute('data-theme');
    return () => {
      if (previous === null) root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', previous);
    };
  }, [enabled]);

  useEffect(() => {
    if (enabled && theme !== saved) setThemeSettings({ theme });
  }, [enabled, theme, saved, setThemeSettings]);

  useLayoutEffect(() => {
    if (!enabled) return;
    let stale = false;
    // The page keeps the theme it has until the new one's CSS is there, so it never shows half of one.
    void loadTheme(theme).then(() => {
      if (stale) return;
      document.documentElement.setAttribute(
        'data-theme',
        theme === 'hive' ? scheme : `${theme}-${scheme}`,
      );
    });
    return () => {
      stale = true;
    };
  }, [enabled, theme, scheme]);
};
