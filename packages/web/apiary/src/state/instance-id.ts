import type { StoreApi } from 'zustand/vanilla';
import type { AppState } from '../store';
import { scope } from '../theme/scope';
import { useApiaryStore } from './apiary-store-context';

/** Marks a brick's root so the shortcut bus can tell which instance an element belongs to. */
export const INSTANCE_ATTR = 'data-apiary-instance';

// Keyed by store, not provider: two providers sharing a store are one instance.
const ids = new WeakMap<StoreApi<AppState>, string>();
let next = 0;

const instanceIdFor = (store: StoreApi<AppState>) => {
  let id = ids.get(store);
  if (!id) {
    id = `apiary-${++next}`;
    ids.set(store, id);
  }
  return id;
};

export const useInstanceId = () => instanceIdFor(useApiaryStore());

/** Spread onto a brick's root element. */
export const useInstanceAttr = () => ({ ...scope, [INSTANCE_ATTR]: useInstanceId() });
