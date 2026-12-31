import { createContext, useContext } from 'react';
import type { StoreApi } from 'zustand/vanilla';
import type { AppState } from '../store';

// Its own file: a context exported alongside a component breaks Fast Refresh.
export const ApiaryStoreContext = createContext<StoreApi<AppState> | null>(null);

/**
 * The store the nearest provider created. Throws rather than falling back to a
 * shared instance, which would silently reintroduce the cross-instance bleed a
 * scoped store exists to remove.
 */
export const useApiaryStore = (): StoreApi<AppState> => {
  const store = useContext(ApiaryStoreContext);

  if (!store) {
    throw new Error('Apiary components must be rendered inside an <ApiaryProvider>.');
  }

  return store;
};
