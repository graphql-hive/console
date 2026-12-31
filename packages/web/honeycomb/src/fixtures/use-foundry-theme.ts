import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

const shown = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

/**
 * Lets a preview switch the foundry's own theme. Foundry has no setter, so this presses its T key
 * when the theme on screen is not the one asked for. `system` follows the operating system.
 */
export function useFoundryTheme(): (theme: Theme | 'system') => void {
  const [, setTheme] = useState<Theme>(shown);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(shown()));
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return theme => {
    const wanted =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;
    if (wanted !== shown()) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 't', code: 'KeyT', bubbles: true }));
    }
  };
}
