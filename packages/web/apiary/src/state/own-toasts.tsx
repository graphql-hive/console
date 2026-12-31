import type { ReactNode } from 'react';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../labels/use-labels';
import { NotifyContext } from './notify-context';

const Bridge = ({ children }: { children: ReactNode }) => {
  const { add } = useToast();
  return <NotifyContext.Provider value={add}>{children}</NotifyContext.Provider>;
};

/** Apiary's own toasts, for a host that does not pass `notify`. */
export const OwnToasts = ({ children }: { children: ReactNode }) => {
  const labels = useLabels('toasts');
  return (
    <ToastProvider labels={labels}>
      <Bridge>{children}</Bridge>
    </ToastProvider>
  );
};
