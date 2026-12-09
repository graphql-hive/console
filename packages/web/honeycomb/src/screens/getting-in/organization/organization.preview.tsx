import type { ReactElement, ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { ToastOptions } from '../../../components/floating/toast/toast';
import { PageFocus } from '../../../components/layouts/page/page';
import { entryToasts, focusAccount } from '../../../fixtures/getting-in';
import { pageFocusLabels } from '../../../fixtures/labels';
import {
  CreateOrganizationState,
  createOrganizationStates,
  JoinOrganizationState,
  joinOrganizationStates,
  OwnershipTransferState,
  ownershipTransferStates,
  ScreenToasts,
} from '../getting-in-blocks';
import { gettingInPreviewStyles } from '../getting-in.preview.css';

export const nav: NavPath = 'Screens/GettingIn/Organization';

const toastControl = (toasts: Record<string, ToastOptions>) =>
  ({ type: 'radio', options: ['none', ...Object.keys(toasts)], default: 'none' }) as const;

function Focus({
  toasts,
  toast,
  account = true,
  children,
}: {
  toasts: Record<string, ToastOptions>;
  toast: string;
  account?: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <ScreenToasts toasts={toasts} toast={toast}>
      <div className={gettingInPreviewStyles.frame}>
        <PageFocus
          labels={pageFocusLabels}
          account={
            account
              ? {
                  email: focusAccount.email,
                  signOut: { label: focusAccount.signOut, onClick: () => {} },
                }
              : undefined
          }
        >
          {children}
        </PageFocus>
      </div>
    </ScreenToasts>
  );
}

/** Figma's Screen / Create organization, on Page / Focus. */
export const CreateOrganization = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    run: { type: 'radio', options: ['first', 'extra'], default: 'first' },
    state: { type: 'radio', options: createOrganizationStates, default: 'empty' },
    toast: toastControl(entryToasts.createOrganization),
  }),
  render: values => (
    <Focus toasts={entryToasts.createOrganization} toast={values.toast}>
      <CreateOrganizationState run={values.run} state={values.state} />
    </Focus>
  ),
});

/** Figma's Screen / Join organization. Signed out, the bar has no account. */
export const JoinOrganization = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: joinOrganizationStates, default: 'valid' },
    toast: toastControl(entryToasts.joinOrganization),
  }),
  render: values => (
    <Focus
      toasts={entryToasts.joinOrganization}
      toast={values.toast}
      account={values.state !== 'signed-out'}
    >
      <JoinOrganizationState state={values.state} />
    </Focus>
  ),
});

/** Figma's Screen / Accept ownership transfer. */
export const AcceptOwnershipTransfer = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: ownershipTransferStates, default: 'ask' },
    toast: toastControl(entryToasts.ownershipTransfer),
  }),
  render: values => (
    <Focus toasts={entryToasts.ownershipTransfer} toast={values.toast}>
      <OwnershipTransferState state={values.state} />
    </Focus>
  ),
});
