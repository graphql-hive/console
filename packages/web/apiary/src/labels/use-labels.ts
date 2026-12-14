import { useContext, useMemo, useSyncExternalStore } from 'react';
import { ApiaryStoreContext } from '../state/apiary-store-context';
import { defaultLabels, type ApiaryLabels } from './labels';

const unsubscribed = () => () => {};

/**
 * One section of what Apiary says: the provider's labels, with the component's own `labels` prop
 * over them. Outside a provider, as for Editor or SdlViewer, the defaults stand in for the
 * provider's.
 */
export const useLabels = <Section extends keyof ApiaryLabels>(
  section: Section,
  own?: Partial<ApiaryLabels[Section]>,
): ApiaryLabels[Section] => {
  const store = useContext(ApiaryStoreContext);
  const provided = useSyncExternalStore(store ? store.subscribe : unsubscribed, () =>
    store ? store.getState().labels[section] : defaultLabels[section],
  );
  return useMemo(() => (own ? { ...provided, ...own } : provided), [provided, own]);
};
