import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { DataBlock } from '../../../components/blocks/block/data-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { ManageSubscriptionForm } from '../../../components/forms/manage-subscription-form/manage-subscription-form';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { dataBlockLabels, noAccessBlockLabels, toastLabels } from '../../../fixtures/labels';
import { subscription } from '../../../fixtures/subscription';
import {
  manageSubscriptionPresets,
  useManageSubscriptionForm,
  type ManageSubscriptionPreset,
} from '../../../fixtures/use-manage-subscription-form';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/ManageSubscription';

const states = [...manageSubscriptionPresets, 'couldn’t load', 'no access'] as const;

type State = (typeof states)[number];
type Values = { state: State };

const text = subscription.form;
const backHere = { children: text.back, href: '#' };
const failedLabels = { ...dataBlockLabels(text.title), error: text.failed, retry: text.retry };

type FieldsProps = { preset: ManageSubscriptionPreset; onLeave: () => void };

function Fields({ preset, onLeave }: FieldsProps): ReactElement {
  const toasts = useToast();
  const done = (toast: { title: string; description: string }) => {
    toasts.add({ tone: 'success', ...toast });
    onLeave();
  };
  const { form, confirm } = useManageSubscriptionForm({
    preset,
    onCancel: onLeave,
    onUpgraded: () => done(text.toasts.upgraded),
    onUpgradeFailed: () => toasts.add({ tone: 'danger', ...text.toasts.failed }),
    onVolumeUpdated: millions => done(text.toasts.volume(millions)),
    onDowngraded: () => done(text.toasts.downgraded),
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
  const [retried, setRetried] = useState(false);
  const failed = state === 'couldn’t load' && !retried;
  const hidden = state === 'no access';
  const preset = state === 'couldn’t load' || hidden ? 'on hobby' : state;

  return (
    <FixtureShell scope="organization" startOn={{ section: 'Subscription' }}>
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
            <Fields preset={preset} onLeave={() => onLeave?.()} />
          )}
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Manage subscription, on Page / Article: the form that changes the plan and its
 * reserved volume. `state` places the form; from there the plans, the slider and the fields work.
 * A downgrade asks first, and every result is a toast.
 */
export const ManageSubscriptionScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'upgrade to pro' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <ManageSubscription key={values.state} {...values} />
    </ToastProvider>
  ),
});
