import type { ReactNode } from 'react';
import { Form } from '@graphql-hive/honeycomb-primitives';
import { deleteConfirmStyles as styles } from './delete-confirm.css';

type DeleteConfirmProps = {
  title: ReactNode;
  description: ReactNode;
  labels: { cancel: string; confirm: string };
  onCancel: () => void;
  onConfirm: () => void;
};

/** The ask in a popover before something the host keeps is deleted. */
export const DeleteConfirm = ({
  title,
  description,
  labels,
  onCancel,
  onConfirm,
}: DeleteConfirmProps) => (
  <div className={styles.root}>
    <Form
      size="sm"
      title={title}
      description={description}
      onSubmit={onConfirm}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        { label: labels.confirm, submit: true, variant: 'danger' },
      ]}
    />
  </div>
);
