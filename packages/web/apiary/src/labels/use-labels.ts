import { useContext, useMemo, useState, useSyncExternalStore } from 'react';
import { ApiaryStoreContext } from '../state/apiary-store-context';
import { defaultLabels, type ApiaryLabels } from './labels';

const unsubscribed = () => () => {};

const sameEntries = (a: object, b: object) => {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(key => Object.is(a[key as keyof typeof a], b[key as keyof typeof b]))
  );
};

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
  // A host often writes `labels={{ ... }}` inline. The same strings give the same object back, so
  // what is memoized on the labels is not rebuilt on every render.
  const [kept, setKept] = useState(own);
  if (own !== kept && !(own && kept && sameEntries(own, kept))) {
    setKept(own);
  }
  return useMemo(() => (kept ? { ...provided, ...kept } : provided), [provided, kept]);
};
