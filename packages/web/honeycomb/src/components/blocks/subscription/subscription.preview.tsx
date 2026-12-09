import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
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
import { usageChart, usageHeadline, usageStateNames } from '../../../fixtures/usage';
import { StatsBlock } from '../insights/stats-block';
import { InvoicesBlock } from './invoices-block';
import { PaymentMethodBlock } from './payment-method-block';
import { PriceBlock } from './price-block';
import { UsageBlock, type UsageBlockView } from './usage-block';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/Subscription';

const text = subscription;
const column = { width: '47.5rem' } as const;
const planStates = ['pro', 'pro trial', 'hobby', 'enterprise', 'loading', 'error'] as const;

/** Figma's Plan block: `StatsBlock` with the plan's four stats and its own couldn't-load line. */
export const Plan = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: planStates, default: 'pro' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div style={column}>
        <StatsBlock
          state={state === 'loading' || state === 'error' ? state : 'populated'}
          items={state === 'loading' || state === 'error' ? [] : planStats[state]}
          onRetry={() => {}}
          labels={planBlockLabels}
        />
      </div>
    </div>
  ),
});

const usageStates = [...usageStateNames, 'first month', 'loading', 'error'] as const;

function HeldUsage({
  state,
  start,
}: {
  state: (typeof usageStates)[number];
  start: UsageBlockView;
}): ReactElement {
  const [view, setView] = useState(start);
  const usage =
    state === 'first month' || state === 'loading' || state === 'error' ? 'populated' : state;
  const first = state === 'first month' && view === 'months';
  return (
    <UsageBlock
      state={state === 'loading' || state === 'error' ? state : 'populated'}
      view={view}
      onViewChange={setView}
      range={usageRangeText[view]}
      headline={usageHeadline(usage)}
      chart={view === 'month' ? usageChart(usage) : first ? undefined : usageByMonth}
      note={first ? text.usage.firstMonth : undefined}
      onRetry={() => {}}
      labels={usageBlockLabels}
    />
  );
}

/** Figma's Usage block. The segments switch between this month and one bar per month. */
export const Usage = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: usageStates, default: 'populated' },
    view: { type: 'radio', options: ['month', 'months'] as const, default: 'month' },
  }),
  render: ({ state, view }) => (
    <div className={blockPreviewStyles.page}>
      <div style={column}>
        <HeldUsage key={`${state} ${view}`} state={state} start={view} />
      </div>
    </div>
  ),
});

const priceStates = ['pro', 'pro trial', 'hobby', 'loading'] as const;

/** Figma's Price block: the price table of the plan the organization is on. */
export const Price = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: priceStates, default: 'pro' },
  }),
  render: ({ state }) => {
    const kind = state === 'hobby' ? 'hobby' : state === 'pro trial' ? 'trial' : 'pro';
    return (
      <div className={blockPreviewStyles.page}>
        <div style={column}>
          <PriceBlock
            state={state === 'loading' ? 'loading' : 'populated'}
            rows={priceRows[kind](reservedVolume)}
            total={priceTotals[kind](reservedVolume)}
            labels={priceBlockLabels}
          />
        </div>
      </div>
    );
  },
});

const paymentStates = ['card', 'payment rejected', 'view only', 'loading'] as const;
const pay = text.payment;

/** Figma's Payment method block. View only keeps the button, off, and says which permission it needs. */
export const PaymentMethod = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: paymentStates, default: 'card' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div style={column}>
        <PaymentMethodBlock
          state={state === 'loading' ? 'loading' : 'card'}
          card={pay.cards.visa}
          billingLink={
            state === 'view only'
              ? undefined
              : { label: pay.billing, href: pay.billingHref, target: '_blank', rel: 'noreferrer' }
          }
          change={{ label: pay.change, disabled: state === 'view only', onClick: () => {} }}
          why={state === 'view only' ? pay.cantChange : undefined}
          rejected={state === 'payment rejected' ? pay.rejected : undefined}
          labels={{ title: pay.title }}
        />
      </div>
    </div>
  ),
});

const invoiceStates = ['list', 'payment failed', 'none yet', 'hobby', 'loading', 'error'] as const;

/** Figma's Invoices block. A plan with no invoices says why in a sentence. */
export const Invoices = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: invoiceStates, default: 'list' },
  }),
  render: ({ state }) => (
    <div className={blockPreviewStyles.page}>
      <div style={column}>
        <InvoicesBlock
          state={state === 'loading' || state === 'error' ? state : 'populated'}
          invoices={
            state === 'list' ? invoices : state === 'payment failed' ? invoicesPaymentFailed : []
          }
          empty={state === 'hobby' ? text.invoices.hobby : text.invoices.trial}
          onRetry={() => {}}
          labels={invoicesBlockLabels}
        />
      </div>
    </div>
  ),
});
