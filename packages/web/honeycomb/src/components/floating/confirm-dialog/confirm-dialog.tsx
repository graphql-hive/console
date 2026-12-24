import type { ReactElement, ReactNode } from 'react';
import { Dialog } from '@graphql-hive/honeycomb-primitives';

export type ConfirmDialogLabels = {
  cancel: string;
  /** Named after what it does: "Delete group", "Revoke token". */
  confirm: string;
};

export type ConfirmDialogProps = {
  open: boolean;
  /** What happens, as a question or a statement: "Delete On-call?". */
  title: ReactNode;
  /** What it means and what can't be undone, in a sentence or two. */
  children: ReactNode;
  labels: ConfirmDialogLabels;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * A yes-or-no before something that takes something away. A click outside doesn't close it, and
 * focus starts on Cancel.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  labels,
  onCancel,
  onConfirm,
}: ConfirmDialogProps): ReactElement {
  return (
    <Dialog
      open={open}
      alert
      onOpenChange={next => (next ? undefined : onCancel())}
      title={title}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        { label: labels.confirm, variant: 'danger', onClick: onConfirm },
      ]}
    >
      {children}
    </Dialog>
  );
}
