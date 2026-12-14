import type { ReactNode } from 'react';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { NotifyContext } from './notify-context';

const Bridge = ({ children }: { children: ReactNode }) => {
  const { add } = useToast();
  return <NotifyContext.Provider value={add}>{children}</NotifyContext.Provider>;
};

/** Apiary's own toasts, for a host that does not pass `notify`. */
export const OwnToasts = ({ children }: { children: ReactNode }) => (
  <ToastProvider labels={{ region: 'Notifications', dismiss: 'Dismiss' }}>
    <Bridge>{children}</Bridge>
  </ToastProvider>
);
