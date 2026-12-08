import type { ReactElement } from 'react';
import type { StoreApi } from 'zustand/vanilla';
import { render, type RenderOptions } from '@testing-library/react';
import { ApiaryProvider } from '../state/apiary-provider';
import {
  createApiaryStore,
  type ApiaryInitialState,
  type AppState,
  type CreateApiaryStoreOptions,
} from '../store';

/**
 * Memory-backed by default: jsdom shares one localStorage per file, so
 * persisted settings would otherwise leak between tests.
 */
export const createTestStore = (
  initialState?: ApiaryInitialState,
  options?: Omit<CreateApiaryStoreOptions, 'initialState'>,
): StoreApi<AppState> => createApiaryStore({ persist: false, ...options, initialState });

type RenderWithProviderOptions = RenderOptions & {
  store?: StoreApi<AppState>;
};

export const renderWithProvider = (
  ui: ReactElement,
  { store = createTestStore(), ...options }: RenderWithProviderOptions = {},
) => ({
  store,
  ...render(ui, {
    wrapper: ({ children }) => <ApiaryProvider store={store}>{children}</ApiaryProvider>,
    ...options,
  }),
});
