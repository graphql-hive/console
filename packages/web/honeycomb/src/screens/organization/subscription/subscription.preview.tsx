import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { InvoicesBlock } from '../../../components/blocks/subscription/invoices-block';
import { PaymentMethodBlock } from '../../../components/blocks/subscription/payment-method-block';
import { PriceBlock } from '../../../components/blocks/subscription/price-block';
import {
  UsageBlock,
  type UsageBlockView,
} from '../../../components/blocks/subscription/usage-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { PaymentMethodForm } from '../../../components/forms/manage-subscription-form/payment-method-form';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { noAccessBlockLabels, toastLabels } from '../../../fixtures/labels';
import {
  allInvoices,
  invoices,
  invoicesBlockLabels,
  invoicesPaymentFailed,
  planBlockLabels,
  planStats,
  priceBlockLabels,
  priceRows,
  priceTotals,
  reservedVolume,
  subscription,
  usageBlockLabels,
  usageByMonth,
  usageRangeText,
} from '../../../fixtures/subscription';
import { usageChart, usageHeadline, type UsageStateName } from '../../../fixtures/usage';
import { useCardField } from '../../../fixtures/use-manage-subscription-form';
import { FixtureShell } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Subscription';

const states = [
  'pro',
  'pro trial',
  'hobby',
  'enterprise',
  'loading',
  'couldn’t load',
  'view only',
  'no access',
  'payment rejected',
  'limit reached',
] as const;
const views = ['this month', 'by month', 'first month'] as const;
const dialogs = [
  'none',
  'change payment method',
  'not accepted',
  'saving',
  'couldn’t save',
] as const;

type State = (typeof states)[number];
type DialogName = (typeof dialogs)[number];
type Values = {
  state: State;
  usage: (typeof views)[number];
  dialog: DialogName;
  moreInvoices: boolean;
};

const text = subscription;
const pay = text.payment;

const plans = {
  'pro trial': 'pro trial',
  hobby: 'hobby',
  enterprise: 'enterprise',
} as const satisfies Partial<Record<State, keyof typeof planStats>>;

const usageOf: Partial<Record<State, UsageStateName>> = {
  hobby: 'no-usage',
  enterprise: 'unlimited',
  'limit reached': 'over-limit',
};

type CardDialogProps = {
  start: DialogName;
  onClose: () => void;
  onSaved: () => void;
};

function CardDialogForm({ start, onClose, onSaved }: CardDialogProps): ReactElement {
  const typed = start === 'none' || start === 'change payment method';
  const card = useCardField(
    typed ? '' : text.cardField[start === 'not accepted' ? 'bad' : 'good'],
    start === 'not accepted',
  );
  const [failed, setFailed] = useState(start === 'couldn’t save');
  const { value: _value, ...field } = card;
  return (
    <PaymentMethodForm
      card={field}
      error={failed ? pay.dialog.failed : undefined}
      busy={start === 'saving'}
      labels={{ cancel: text.cancel, submit: pay.dialog.submit, saving: pay.dialog.saving }}
      onCancel={onClose}
      onSubmit={() => {
        setFailed(false);
        onSaved();
      }}
    />
  );
}

export function Subscription({
  state,
  usage,
  dialog,
  moreInvoices,
  onManage,
}: Values & { onManage?: () => void }): ReactElement {
  const toasts = useToast();
  const [retried, setRetried] = useState(false);
  const [view, setView] = useState<UsageBlockView>(usage === 'this month' ? 'month' : 'months');
  const [changing, setChanging] = useState(dialog !== 'none');
  const [card, setCard] = useState<keyof typeof pay.cards>('visa');
  const [shown, setShown] = useState(invoices.length);
  const paged = moreInvoices && state !== 'payment rejected';

  const failed = state === 'couldn’t load' && !retried;
  const loading = state === 'loading';
  const hidden = state === 'no access';
  const viewOnly = state === 'view only';
  const plan = state in plans ? plans[state as keyof typeof plans] : 'pro';
  const paid = plan === 'pro' || plan === 'pro trial';
  const known = !loading && !failed && !hidden;
  const block = loading ? 'loading' : 'populated';
  const usageState = usageOf[state] ?? 'populated';
  const lede = state === 'limit reached' ? text.ledes['limit reached'] : text.ledes[plan];

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Subscription' }}
      action={
        loading || failed
          ? undefined
          : viewOnly || hidden
            ? {
                label: text.manage,
                disabled: true,
                disabledReason: text.cantManage,
                onClick: () => {},
              }
            : { label: text.manage, onClick: () => onManage?.() }
      }
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={text.overline}
              title={text.title}
              lede={known ? lede : undefined}
              loading={loading}
            />
          }
          notes={
            known ? (
              <MarginNote tone="neutral" title={text.atLimit.title}>
                {text.atLimit.body}
              </MarginNote>
            ) : undefined
          }
        >
          {hidden ? (
            <NoAccessBlock labels={noAccessBlockLabels.viewBilling} />
          ) : failed ? (
            <StatsBlock
              state="error"
              items={[]}
              onRetry={() => setRetried(true)}
              labels={planBlockLabels}
            />
          ) : (
            <Stack gap={6}>
              <StatsBlock state={block} items={planStats[plan]} labels={planBlockLabels} />
              <UsageBlock
                state={block}
                view={view}
                onViewChange={setView}
                range={usageRangeText[view]}
                headline={usageHeadline(usageState)}
                chart={
                  view === 'month'
                    ? usageChart(usageState)
                    : usage === 'first month'
                      ? undefined
                      : usageByMonth
                }
                note={
                  view === 'months' && usage === 'first month' ? text.usage.firstMonth : undefined
                }
                labels={usageBlockLabels}
              />
              {plan === 'enterprise' ? null : (
                <PriceBlock
                  state={block}
                  rows={
                    plan === 'hobby'
                      ? priceRows.hobby()
                      : priceRows[plan === 'pro' ? 'pro' : 'trial'](reservedVolume)
                  }
                  total={
                    plan === 'hobby'
                      ? priceTotals.hobby()
                      : priceTotals[plan === 'pro' ? 'pro' : 'trial'](reservedVolume)
                  }
                  labels={priceBlockLabels}
                />
              )}
              {paid ? (
                <PaymentMethodBlock
                  state={loading ? 'loading' : 'card'}
                  card={pay.cards[card]}
                  billingLink={
                    viewOnly
                      ? undefined
                      : {
                          label: pay.billing,
                          href: pay.billingHref,
                          target: '_blank',
                          rel: 'noreferrer',
                        }
                  }
                  change={{
                    label: pay.change,
                    disabled: viewOnly,
                    onClick: () => setChanging(true),
                  }}
                  why={viewOnly ? pay.cantChange : undefined}
                  rejected={state === 'payment rejected' ? pay.rejected : undefined}
                  labels={{ title: pay.title }}
                />
              ) : null}
              {plan === 'enterprise' ? null : (
                <InvoicesBlock
                  state={block}
                  invoices={
                    plan !== 'pro'
                      ? []
                      : state === 'payment rejected'
                        ? invoicesPaymentFailed
                        : paged
                          ? allInvoices.slice(0, shown)
                          : invoices
                  }
                  count={plan === 'pro' && paged ? allInvoices.length : undefined}
                  footer={
                    plan === 'pro' && paged
                      ? {
                          text: text.invoices.showing(
                            Math.min(shown, allInvoices.length),
                            allInvoices.length,
                          ),
                          action:
                            shown < allInvoices.length
                              ? {
                                  label: text.invoices.loadMore,
                                  onClick: () => setShown(shown + invoices.length),
                                }
                              : undefined,
                        }
                      : undefined
                  }
                  empty={plan === 'hobby' ? text.invoices.hobby : text.invoices.trial}
                  labels={invoicesBlockLabels}
                />
              )}
            </Stack>
          )}
          <Dialog
            open={changing && known && paid && !viewOnly}
            onOpenChange={setChanging}
            title={pay.dialog.title}
            content={
              <CardDialogForm
                start={dialog}
                onClose={() => setChanging(false)}
                onSaved={() => {
                  setChanging(false);
                  setCard('mastercard');
                  toasts.add({ tone: 'success', ...pay.dialog.done });
                }}
              />
            }
          >
            {pay.dialog.description}
          </Dialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Subscription, on Page / Article: the plan, this month's usage, what it costs,
 * the card and the invoices. Manage subscription goes to its own page; Change payment method opens
 * the dialog (`dialog` places it). A plan shows only the blocks it has.
 */
export const SubscriptionScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'pro' },
    usage: { type: 'radio', options: views, default: 'this month' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    moreInvoices: { type: 'boolean', default: false },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Subscription
        key={`${values.state} ${values.usage} ${values.dialog} ${values.moreInvoices}`}
        {...values}
      />
    </ToastProvider>
  ),
});
