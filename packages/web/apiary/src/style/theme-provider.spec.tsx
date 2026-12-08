import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand/vanilla';
import { act, render } from '@testing-library/react';
import { ApiaryProvider } from '../state/apiary-provider';
import { useAppStore } from '../state/use-app-store';
import type { AppState } from '../store';
import { createTestStore } from '../test-utils/render-with-provider';
import { darkTheme, lightTheme } from '../theme';
import { ThemeProvider } from './theme-provider';

/** jsdom has no matchMedia, and the provider asks it for the system theme. */
const systemPrefers = (scheme: 'light' | 'dark') => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: scheme === 'dark',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
};

// theme={false} so ApiaryProvider supplies only the store: this file is testing the
// ThemeProvider it would otherwise have rendered for us.
const renderThemed = (children: ReactNode, store: StoreApi<AppState> = createTestStore()) => ({
  store,
  ...render(
    <ApiaryProvider store={store} theme={false}>
      <ThemeProvider>{children}</ThemeProvider>
    </ApiaryProvider>,
  ),
});

const rootClasses = () => document.documentElement.className;

describe('ThemeProvider', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    systemPrefers('light');
  });

  it('follows the OS while the preference is system', () => {
    systemPrefers('dark');
    renderThemed('child');

    expect(rootClasses()).toContain(darkTheme);
  });

  // The preference lives in the store, so anything holding the store can drive
  // the theme, which is how foundry pushes its toolbar toggle in.
  it('takes an explicit preference from the store', () => {
    const { store } = renderThemed('child');
    expect(rootClasses()).toContain(lightTheme);

    act(() => store.setState({ theme: 'dark' }));

    expect(rootClasses()).toContain(darkTheme);
    expect(rootClasses()).not.toContain(lightTheme);
  });

  it('writes the preference back through the context', () => {
    let setTheme: ((theme: 'dark') => void) | undefined;

    const Probe = () => {
      setTheme = useAppStore.use.setTheme();
      return null;
    };

    const { store } = renderThemed(<Probe />);
    act(() => setTheme?.('dark'));

    expect(store.getState().theme).toBe('dark');
    expect(rootClasses()).toContain(darkTheme);
  });

  it('is supplied by ApiaryProvider unless opted out', () => {
    render(<ApiaryProvider store={createTestStore({ theme: 'dark' })}>child</ApiaryProvider>);

    expect(rootClasses()).toContain(darkTheme);
  });
});
