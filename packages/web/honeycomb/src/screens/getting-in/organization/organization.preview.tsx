import type { ReactElement, ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { useToast, type ToastOptions } from '@graphql-hive/honeycomb-primitives';
import { PageFocus } from '../../../components/layouts/page/page';
import {
  createOrganization as createText,
  entryToasts,
  focusAccount,
} from '../../../fixtures/getting-in';
import { pageFocusLabels } from '../../../fixtures/labels';
import { Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { createOrganization } from '../../../fixtures/queries/getting-in';
import { ShellDocument } from '../../../fixtures/queries/shell';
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
  // The signed-in person's address, as nectar has it.
  const email = useAnswer(ShellDocument)?.me.email ?? focusAccount.email;
  return (
    <ScreenToasts toasts={toasts} toast={toast}>
      <div className={gettingInPreviewStyles.frame}>
        <PageFocus
          labels={pageFocusLabels}
          account={
            account
              ? {
                  email,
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

type CreateValues = Pick<Parameters<typeof CreateOrganizationState>[0], 'run' | 'state'>;

function Creating(values: CreateValues): ReactElement {
  const toasts = useToast();
  return (
    <CreateOrganizationState
      {...values}
      onCreate={slug => {
        const answer = createOrganization(slug);
        if (!answer.slug && !answer.refused) {
          toasts.add(createText.created(slug));
        }
        return answer;
      }}
    />
  );
}

/**
 * Figma's Screen / Create organization, on Page / Focus. Create is sent to nectar, which checks the
 * slug as the API does: a taken or reserved one is said on the field, and a new organization shows
 * in every shell's Navigator until `reset`.
 */
export const CreateOrganization = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    run: { type: 'radio', options: ['first', 'extra'], default: 'first' },
    state: { type: 'radio', options: createOrganizationStates, default: 'empty' },
    toast: toastControl(entryToasts.createOrganization),
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <Focus toasts={entryToasts.createOrganization} toast={values.toast}>
        <Creating run={values.run} state={values.state} />
      </Focus>
    </Session>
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
