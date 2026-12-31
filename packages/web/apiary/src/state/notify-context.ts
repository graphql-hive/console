import { createContext, useContext } from 'react';
import type { ToastOptions } from '@graphql-hive/honeycomb-primitives';

/** Shows the result of an action as a toast. */
export type Notify = (toast: ToastOptions) => void;

// Its own file: a context exported alongside a component breaks Fast Refresh.
export const NotifyContext = createContext<Notify>(() => undefined);

export const useNotify = (): Notify => useContext(NotifyContext);
