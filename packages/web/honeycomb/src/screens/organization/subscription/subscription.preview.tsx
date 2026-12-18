import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { StatsBlock } from '../../../components/blocks/insights/stats-block';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { InvoicesBlock } from '../../../components/blocks/subscription/invoices-block';
import { PaymentMethodBlock } from '../../../components/blocks/subscription/payment-method-block';
import { PriceBlock } from '../../../components/blocks/subscription/price-block';
import {
  UsageBlock,
  type UsageBlockView,
} from '../../../components/blocks/subscription/usage-block';
import { PaymentMethodForm } from '../../../components/forms/manage-subscription-form/payment-method-form';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { noAccessBlockLabels, toastLabels } from '../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  OrganizationSubscriptionDocument,
  toSubscription,
} from '../../../fixtures/queries/subscription';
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
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Organization/Subscription/Subscription';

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

function Subscription({ state, usage, dialog, moreInvoices }: Values): ReactElement {
  const toasts = useToast();
  const { organization, shell } = useScreenOrganization();
  const asked = toSubscription(
    useAnswer(OrganizationSubscriptionDocument, { organizationSlug: organization }),
    nectar.now,
  );
  const [retried, setRetried] = useState(false);
  const [view, setView] = useState<UsageBlockView>(usage === 'this month' ? 'month' : 'months');
  const [changing, setChanging] = useState(dialog !== 'none');
  // A new card goes to the payment provider, which nectar has none of, so the change is kept here.
  const [card, setCard] = useState<keyof typeof pay.cards>('visa');
  const [changed, setChanged] = useState(false);
  const [shown, setShown] = useState(invoices.length);
  const paged = moreInvoices && state !== 'payment rejected';

  // `pro` and `view only` show the organization's own subscription from nectar, whatever its plan.
  // The other states are Figma's frames, drawn as they are.
  const failed = state === 'couldn’t load' && !retried;
  // After Retry the page is the organization's own, as it would be had it loaded.
  const live =
    state === 'pro' ||
    state === 'view only' ||
    state === 'loading' ||
    state === 'no access' ||
    state === 'couldn’t load'
      ? asked
      : undefined;
  const loading = state === 'loading';
  const hidden = state === 'no access' || live?.canSee === false;
  const viewOnly = state === 'view only' || live?.canManage === false;
  const plan = live?.plan ?? (state in plans ? plans[state as keyof typeof plans] : 'pro');
  const paid = live ? live.card !== undefined : plan === 'pro' || plan === 'pro trial';
  const known = !loading && !failed && !hidden;
  const block = loading ? 'loading' : 'populated';
  const usageState = usageOf[state] ?? 'populated';
  const lede =
    live?.lede ??
    (state === 'limit reached' ? text.ledes['limit reached'] : text.ledes[plan as 'pro']);
  const listed = live
    ? paged
      ? live.invoices.slice(0, shown)
      : live.invoices.slice(0, invoices.length)
    : plan !== 'pro'
      ? []
      : state === 'payment rejected'
        ? invoicesPaymentFailed
        : paged
          ? allInvoices.slice(0, shown)
          : invoices;
  const every = live ? live.invoices.length : allInvoices.length;

  return (
    <FixtureShell
      scope="organization"
      {...shell}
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
            : { label: text.manage, onClick: () => {} }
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
              <StatsBlock
                state={block}
                items={live?.stats ?? planStats[plan as keyof typeof planStats]}
                labels={planBlockLabels}
              />
              <UsageBlock
                state={block}
                view={view}
                onViewChange={setView}
                range={live ? live.usage.range[view] : usageRangeText[view]}
                headline={live?.usage.headline ?? usageHeadline(usageState)}
                chart={
                  view === 'month'
                    ? (live?.usage.month ?? usageChart(usageState))
                    : usage === 'first month'
                      ? undefined
                      : live
                        ? live.usage.months
                        : usageByMonth
                }
                note={
                  view === 'months' && (usage === 'first month' || (live && !live.usage.months))
                    ? text.usage.firstMonth
                    : undefined
                }
                labels={usageBlockLabels}
              />
              {plan === 'enterprise' ? null : (
                <PriceBlock
                  state={block}
                  rows={
                    live?.price?.rows ??
                    (plan === 'hobby'
                      ? priceRows.hobby()
                      : priceRows[plan === 'pro' ? 'pro' : 'trial'](reservedVolume))
                  }
                  total={
                    live?.price?.total ??
                    (plan === 'hobby'
                      ? priceTotals.hobby()
                      : priceTotals[plan === 'pro' ? 'pro' : 'trial'](reservedVolume))
                  }
                  labels={priceBlockLabels}
                />
              )}
              {paid ? (
                <PaymentMethodBlock
                  state={loading ? 'loading' : 'card'}
                  card={changed ? pay.cards[card] : (live?.card ?? pay.cards[card])}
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
                  rejected={
                    state === 'payment rejected' || live?.rejected ? pay.rejected : undefined
                  }
                  labels={{ title: pay.title }}
                />
              ) : null}
              {plan === 'enterprise' ? null : (
                <InvoicesBlock
                  state={block}
                  invoices={listed}
                  count={plan === 'pro' && paged ? every : undefined}
                  footer={
                    plan === 'pro' && paged
                      ? {
                          text: text.invoices.showing(Math.min(shown, every), every),
                          action:
                            shown < every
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
                  setChanged(true);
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
 * the card and the invoices. `pro` and `view only` show the organization's own subscription from
 * nectar, so another organization shows its own plan; the other states are Figma's frames.
 * Manage subscription goes to its own page; Change payment method opens the dialog (`dialog`
 * places it). A plan shows only the blocks it has.
 */
export const SubscriptionScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'pro' },
    usage: { type: 'radio', options: views, default: 'this month' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    moreInvoices: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <Subscription
          key={`${values.state} ${values.usage} ${values.dialog} ${values.moreInvoices}`}
          {...values}
        />
      </ToastProvider>
    </Session>
  ),
});
