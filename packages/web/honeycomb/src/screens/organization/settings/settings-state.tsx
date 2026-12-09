import type { ReactElement, ReactNode } from 'react';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { organizationSettings } from '../../../fixtures/organization-settings';

// Pieces the three organization Settings screens share, on fixture data. Not components to ship.

const text = organizationSettings;

export function SettingsHead({
  page,
}: {
  page: 'general' | 'integrations' | 'singleSignOn';
}): ReactElement {
  return (
    <PageHead
      titleKind="name"
      overline={text.overline}
      title={text[page].title}
      lede={text[page].lede}
    />
  );
}

/** Figma's Couldn't load on all three pages: one banner in place of the blocks. */
export function SettingsFailed({ onRetry }: { onRetry: () => void }): ReactElement {
  return (
    <Banner tone="danger" action={{ label: text.retry, onClick: onRetry }}>
      {text.failed}
    </Banner>
  );
}

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  body: ReactNode;
  cancel?: string;
  submit: string;
  onClose: () => void;
  onConfirm: () => void;
};

/** A yes-or-no before something that takes access away, built like Figma's Leave organization. */
export function ConfirmDialog({
  open,
  title,
  body,
  cancel = text.cancel,
  submit,
  onClose,
  onConfirm,
}: ConfirmDialogProps): ReactElement {
  return (
    <Dialog
      open={open}
      alert
      onOpenChange={next => (next ? undefined : onClose())}
      title={title}
      actions={[
        { label: cancel, variant: 'secondary', onClick: onClose },
        { label: submit, variant: 'danger', onClick: onConfirm },
      ]}
    >
      {body}
    </Dialog>
  );
}
