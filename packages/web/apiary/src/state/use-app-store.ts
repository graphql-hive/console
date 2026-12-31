import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import type { AppState } from '../store';
import { useApiaryStore } from './apiary-store-context';

/** One key of the store the nearest ApiaryProvider created: `useAppValue('query')`. */
export const useAppValue = <K extends keyof AppState>(key: K): AppState[K] =>
  useStore(useApiaryStore(), state => state[key]);

/**
 * Several keys at once: `useAppPick('query', 'setQuery')`. The component renders again only when
 * one of them changes.
 */
export const useAppPick = <K extends keyof AppState>(...keys: K[]): Pick<AppState, K> =>
  useStore(
    useApiaryStore(),
    useShallow(state => {
      const picked = {} as Pick<AppState, K>;
      for (const key of keys) picked[key] = state[key];
      return picked;
    }),
  );
