import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { ManageSubscriptionForm } from '../../../components/forms/manage-subscription-form/manage-subscription-form';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { dataBlockLabels, noAccessBlockLabels, toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  DowngradeToHobbyDocument,
  OrganizationSubscriptionDocument,
  UpdateReservedVolumeDocument,
  UpgradeToProDocument,
} from '../../../fixtures/queries/subscription';
import { subscription } from '../../../fixtures/subscription';
import {
  manageSubscriptionPresets,
  useManageSubscriptionForm,
  type ManageSubscriptionPreset,
} from '../../../fixtures/use-manage-subscription-form';
import {
  FixtureShell,
  useScreenOrganization,
  useShellOrganization,
  type FixtureLink,
} from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Subscription/Manage';

const states = [...manageSubscriptionPresets, 'couldn’t load', 'no access'] as const;

type State = (typeof states)[number];
type Values = { state: State };

const text = subscription.form;
const backHere = { children: text.back, href: '#' };
const failedLabels = { ...dataBlockLabels(text.title), error: text.failed, retry: text.retry };

type FieldsProps = {
  preset: ManageSubscriptionPreset;
  organization: string;
  /** The plan the organization is on in nectar. A change is sent when the form starts from it. */
  plan?: string;
  onLeave: () => void;
};

const million = 1_000_000;

function Fields({ preset, organization, plan, onLeave }: FieldsProps): ReactElement {
  const toasts = useToast();
  // Says what happened and leaves, or says why nectar refused and stays.
  const done = (toast: { title: string; description: string }, refused?: string) => {
    if (refused) {
      toasts.add({ tone: 'danger', title: refused });
      return;
    }
    toasts.add({ tone: 'success', ...toast });
    onLeave();
  };
  const selector = { organizationSlug: organization };
  const { form, confirm } = useManageSubscriptionForm({
    preset,
    onCancel: onLeave,
    // A state drawn for another plan than the organization's changes nothing in nectar.
    onUpgraded: millions =>
      done(
        text.toasts.upgraded,
        plan === 'HOBBY'
          ? send(UpgradeToProDocument, {
              input: { organization: selector, monthlyLimits: { operations: millions * million } },
            })
          : undefined,
      ),
    onUpgradeFailed: () => toasts.add({ tone: 'danger', ...text.toasts.failed }),
    onVolumeUpdated: millions =>
      done(
        text.toasts.volume(millions),
        plan === 'PRO'
          ? send(UpdateReservedVolumeDocument, {
              selector,
              monthlyLimits: { operations: millions * million },
            })
          : undefined,
      ),
    onDowngraded: () =>
      done(
        text.toasts.downgraded,
        plan === 'PRO'
          ? send(DowngradeToHobbyDocument, { input: { organization: selector } })
          : undefined,
      ),
    onContact: () => window.open(text.contactHref, '_self'),
  });
  return (
    <>
      <ManageSubscriptionForm {...form} />
      <Dialog
        open={confirm.open}
        alert
        onOpenChange={next => (next || confirm.busy ? undefined : confirm.onClose())}
        title={text.confirm.title}
        actions={[
          {
            label: subscription.cancel,
            variant: 'secondary',
            disabled: confirm.busy,
            onClick: confirm.onClose,
          },
          {
            label: confirm.busy ? text.sending.downgrade : text.submit.downgrade,
            variant: 'danger',
            disabled: confirm.busy,
            onClick: confirm.onConfirm,
          },
        ]}
      >
        {text.confirm.body}
      </Dialog>
    </>
  );
}

export function ManageSubscription({
  state,
  backLink,
  onLeave,
}: Values & { backLink?: FixtureLink; onLeave?: () => void }): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const routed = useShellOrganization() !== undefined;
  const asked = useAnswer(OrganizationSubscriptionDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const [retried, setRetried] = useState(false);
  const failed = state === 'couldn’t load' && !retried;
  const hidden = state === 'no access' || asked?.viewerCanModifyBilling === false;
  // In a router the form rests on the plan the organization is on, whichever state it was given.
  const resting = ({ HOBBY: 'on hobby', PRO: 'on pro', ENTERPRISE: 'on enterprise' } as const)[
    asked?.plan ?? 'HOBBY'
  ];
  const preset =
    state === 'couldn’t load' || state === 'no access'
      ? 'on hobby'
      : routed && state === 'on pro'
        ? resting
        : state;

  return (
    <FixtureShell scope="organization" {...shell} startOn={{ section: 'Subscription' }}>
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              back={{ ...backHere, ...backLink }}
              overline={subscription.overline}
              title={text.title}
              lede={text.lede}
            />
          }
          notes={
            failed || state === 'loading' ? undefined : (
              <MarginNote tone="neutral" title={text.note.title}>
                {text.note.body}
              </MarginNote>
            )
          }
        >
          {hidden ? (
            <NoAccessBlock labels={noAccessBlockLabels.updateBilling} />
          ) : failed ? (
            <DataBlock
              variant="tray"
              label={text.title}
              state="error"
              onRetry={() => setRetried(true)}
              labels={failedLabels}
            >
              {null}
            </DataBlock>
          ) : (
            <Fields
              key={preset}
              preset={preset}
              organization={organization}
              plan={asked?.plan}
              onLeave={() => onLeave?.()}
            />
          )}
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Manage subscription, on Page / Article: the form that changes the plan and its
 * reserved volume. `state` places the form; from there the plans, the slider and the fields work.
 * A downgrade asks first, and every result is a toast. A change is sent to nectar when the state
 * starts from the plan the organization is on there: acme is on Pro, acme-labs on Hobby.
 */
export const ManageSubscriptionScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'upgrade to pro' },
    ...sessionControls,
  }),
  render: ({ state, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <ManageSubscription key={state} state={state} />
      </ToastProvider>
    </Session>
  ),
});
