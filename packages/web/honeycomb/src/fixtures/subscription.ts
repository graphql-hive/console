import type { StatGroupEntry } from '../components/blocks/stat-group/stat-group';
import type {
  InvoiceRow,
  InvoicesBlockLabels,
} from '../components/blocks/subscription/invoices-block';
import type { PriceRow } from '../components/blocks/subscription/price-table';
import type { UsageBlockLabels } from '../components/blocks/subscription/usage-block';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import type { PlanOption } from '../components/forms/manage-subscription-form/manage-subscription-form';
import { formatCompact, valueTicks } from './charts';
import { dataBlockLabels, statsBlockLabels } from './labels';
import { settingsOrganization as org } from './settings';

export type Plan = 'hobby' | 'pro' | 'enterprise';

const million = 1_000_000;
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** What Pro costs: a base price and a price per million operations reserved. */
export const proPrice = { base: 10, perMillion: 10 };
/** The reserved volume the previews start on, and what acme has used this month, in millions. */
export const reservedVolume = 10;
export const usedVolume = 5.3;
export const volumeRange = { min: 1, max: 5000 };
export const volumeTicks = [
  { value: 1, label: '1M' },
  { value: 10, label: '10M' },
  { value: 100, label: '100M' },
  { value: 1000, label: '1B' },
  { value: 5000, label: '5B' },
];

/** A volume in millions as it is written: "25M", "1.5B". */
export const formatVolume = (millions: number): string =>
  millions >= 1000 ? `${millions / 1000}B` : `${millions}M`;

/** Reads "100M" or "1.5B" as a whole number of millions, or nothing when it isn't one. */
export const parseVolume = (typed: string): number | undefined => {
  const match = /^(\d+(?:\.\d+)?)\s*([mb])$/i.exec(typed.trim());
  if (!match) {
    return undefined;
  }
  const millions = Number(match[1]) * (match[2]!.toLowerCase() === 'b' ? 1000 : 1);
  return Number.isInteger(millions) && millions >= volumeRange.min && millions <= volumeRange.max
    ? millions
    : undefined;
};

export const formatMoney = (dollars: number): string => money.format(dollars);
export const proTotal = (millions: number): number =>
  proPrice.base + proPrice.perMillion * millions;

const none = '—';
const basePrice = 'Base price, unlimited seats';
const trialEnds = '12 Dec 2026';

/** The price table of each plan, for What you pay and the form's Summary. */
export const priceRows = {
  pro: (millions: number): PriceRow[] => [
    { id: 'base', feature: basePrice, unitPrice: '$10.00', total: '$10.00' },
    {
      id: 'operations',
      feature: 'Operations',
      units: formatVolume(millions),
      unitPrice: '$10.00 per 1M',
      total: formatMoney(proPrice.perMillion * millions),
    },
  ],
  trial: (millions: number): PriceRow[] => [
    ...priceRows.pro(millions),
    { id: 'trial', feature: `Free trial, 30 days, ends ${trialEnds}`, total: '$0.00' },
  ],
  hobby: (): PriceRow[] => [
    { id: 'base', feature: basePrice, unitPrice: '$0.00', total: '$0.00' },
    {
      id: 'operations',
      feature: 'Included operations',
      units: '1M',
      unitPrice: '$0.00',
      total: '$0.00',
    },
  ],
};

export const priceTotals = {
  pro: (millions: number) => ({ label: 'Total a month', value: formatMoney(proTotal(millions)) }),
  trial: (millions: number) => ({
    label: 'Total a month, after the trial ends',
    value: formatMoney(proTotal(millions)),
  }),
  hobby: () => ({ label: 'Total a month', value: 'Free' }),
};

export const priceTableLabels = {
  feature: 'Feature',
  units: 'Units',
  unitPrice: 'Unit price',
  total: 'Total',
  none,
};

export const priceBlockLabels = {
  ...dataBlockLabels('What you pay'),
  ...priceTableLabels,
  title: 'What you pay',
};

const stat = (label: string, value: string, change: string, caption: string): StatGroupEntry => ({
  label,
  value,
  change,
  caption,
});

/** Figma's Plan block: four stats for each plan. */
export const planStats = {
  pro: [
    stat('Plan', 'Pro', '$110.00 a month', 'base price, 10M operations'),
    stat('Next invoice', '$110.00', '1 Dec 2026', 'charged to Visa ending 4242'),
    stat('Operations limit', '10M', 'a month', 'the reserved volume'),
    stat('Retention', '90 days', 'of usage data', 'set by the plan'),
  ],
  'pro trial': [
    stat('Plan', 'Pro', 'free trial, 21 days left', '$110.00 a month afterwards'),
    stat('First invoice', '$110.00', trialEnds, 'when the trial ends'),
    stat('Operations limit', '10M', 'a month', 'the reserved volume'),
    stat('Retention', '90 days', 'of usage data', 'set by the plan'),
  ],
  hobby: [
    stat('Plan', 'Hobby', 'free', 'no card needed'),
    stat('Next invoice', 'None', 'Hobby is never invoiced', 'upgrade to Pro for more'),
    stat('Operations limit', '1M', 'a month', 'fixed on Hobby'),
    stat('Retention', '7 days', 'of usage data', 'set by the plan'),
  ],
  enterprise: [
    stat('Plan', 'Enterprise', 'a contract with The Guild', 'changed by The Guild'),
    stat('Invoices', 'By contract', 'sent by The Guild', 'not listed here'),
    stat('Operations limit', 'Unlimited', 'a month', 'set in the contract'),
    stat('Retention', '365 days', 'of usage data', 'set by the plan'),
  ],
} satisfies Record<string, StatGroupEntry[]>;

/** What the Subscription page says around an organization's own plan, usage and invoices. */
export const subscriptionWords = {
  card: (brand: string, last4: string) => `${brand} ending ${last4}`,
  cardExpires: (month: string, year: number) => `Expires ${month}/${year}`,
  days: (count: number) => `${count} days`,
  nextInvoice: (amount: string, day: string) => ` The next invoice is ${amount}, on ${day}.`,
  lede: {
    enterprise: (organization: string) =>
      `${organization} is on an Enterprise contract. The Guild invoices it directly, so there are no invoices here.`,
    exceeded: (organization: string, plan: string, volume: string, invoice: string) =>
      `${organization} is on ${plan} and has used all ${volume} of this month’s operations.${invoice}`,
    pro: (organization: string, invoice: string) => `${organization} is on Pro.${invoice}`,
    hobby: (organization: string, volume: string, retention: string) =>
      `${organization} is on Hobby, which is free: ${volume} operations a month and ${retention} of usage data.`,
  },
  stats: {
    retention: (kept: string) => stat('Retention', kept, 'of usage data', 'set by the plan'),
    pro: {
      plan: (monthly: string, volume: string) =>
        stat('Plan', 'Pro', `${monthly} a month`, `base price, ${volume} operations`),
      invoice: (next: { amount: string; day: string } | undefined, card: string | undefined) =>
        stat(
          'Next invoice',
          next ? next.amount : 'None',
          next ? next.day : 'not issued yet',
          card ? `charged to ${card}` : 'no card on file',
        ),
      limit: (volume: string) => stat('Operations limit', volume, 'a month', 'the reserved volume'),
    },
    hobby: {
      plan: planStats.hobby[0]!,
      invoice: planStats.hobby[1]!,
      limit: (volume: string) => stat('Operations limit', volume, 'a month', 'fixed on Hobby'),
    },
    enterprise: {
      plan: planStats.enterprise[0]!,
      invoices: planStats.enterprise[1]!,
      limit: planStats.enterprise[2]!,
    },
  },
  headline: {
    of: (used: string, limit: string) => `${used} of ${limit}`,
    paused: (resumes: string) => `paused, resumes ${resumes}`,
    nothingYet: 'no operations yet this month',
    onPace: (amount: string) => `on pace for ${amount}`,
    reaches: (day: string) => `reaches the limit around ${day}`,
    soFar: 'operations so far',
  },
  firstOf: (month: string) => `1 ${month}`,
  month: {
    label: 'Operations used this month against the plan’s limit',
    used: 'Used',
    projected: 'Projected',
    limit: (plan: string, volume: string) => `${plan} plan limit · ${volume}`,
    paused: 'Collection paused',
    unaffected: 'Your API traffic isn’t affected.',
    range: (days: number, month: string, year: number) => `1 to ${days} ${month} ${year}`,
  },
  months: {
    label: 'Operations collected each month',
    series: 'Operations collected',
    of: (month: string, year: string) => `${month} ${year}`,
    range: (from: string, to: string, year: string) => `${from} to ${to} ${year}`,
    inProgress: (month: string) => `${month} is still in progress`,
  },
  invoiceStatus: {
    PAID: { tone: 'success', label: 'Paid' },
    OPEN: { tone: 'danger', label: 'Payment failed' },
    UNCOLLECTIBLE: { tone: 'danger', label: 'Payment failed' },
    DRAFT: { tone: 'neutral', label: 'Draft' },
    VOID: { tone: 'neutral', label: 'Void' },
  },
  period: (firstDay: number, lastDay: string) => `${firstDay} to ${lastDay}`,
} as const;

export const planBlockLabels = {
  ...statsBlockLabels('Plan'),
  error: 'Couldn’t load the subscription. Nothing has changed on your plan.',
};

export const usageBlockLabels: UsageBlockLabels = {
  ...dataBlockLabels('Usage'),
  titles: { month: 'Usage this month', months: 'Usage by month' },
  views: { month: 'This month', months: 'By month' },
  view: 'Usage view',
};

export const usageRangeText = { month: '1 to 30 Nov 2026', months: 'May to Nov 2026' };

const months = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const collected = [2.4, 3.1, 4.6, 5.8, 8.7, 9.4, usedVolume].map(value => value * million);

/** Figma's Usage by month: one bar per month, the last one still filling. */
export const usageByMonth: TimeSeriesSeriesProps = {
  label: 'Operations collected each month',
  kind: 'bars',
  series: [{ label: 'Operations collected', color: 'accent', values: collected }],
  yMax: 12 * million,
  yTicks: valueTicks(12 * million, 3 * million, formatCompact),
  xTicks: months.map((label, index) => ({ at: (index + 0.5) / months.length, label })),
  formatPoint: index => `${months[index]} 2026`,
  formatValue: formatCompact,
  legendNote: 'November is still in progress',
  height: 193,
};

const invoice = (date: string, period: string, amount: string): InvoiceRow => ({
  id: date,
  date,
  period,
  amount,
  status: { tone: 'success', label: 'Paid' },
  href: 'https://example.com/invoice.pdf',
});

export const invoices: InvoiceRow[] = [
  invoice('1 Nov 2026', '1 to 31 Oct 2026', '$110.00'),
  invoice('1 Oct 2026', '1 to 30 Sep 2026', '$110.00'),
  invoice('1 Sep 2026', '1 to 31 Aug 2026', '$90.00'),
  invoice('1 Aug 2026', '1 to 31 Jul 2026', '$60.00'),
  invoice('1 Jul 2026', '1 to 30 Jun 2026', '$60.00'),
];

/** Every invoice acme has, for a list that shows five at a time. */
export const allInvoices: InvoiceRow[] = [
  ...invoices,
  invoice('1 Jun 2026', '1 to 31 May 2026', '$60.00'),
  invoice('1 May 2026', '1 to 30 Apr 2026', '$60.00'),
  invoice('1 Apr 2026', '1 to 31 Mar 2026', '$40.00'),
  invoice('1 Mar 2026', '1 to 28 Feb 2026', '$40.00'),
  invoice('1 Feb 2026', '1 to 31 Jan 2026', '$40.00'),
  invoice('1 Jan 2026', '1 to 31 Dec 2025', '$20.00'),
  invoice('1 Dec 2025', '1 to 30 Nov 2025', '$20.00'),
  invoice('1 Nov 2025', '1 to 31 Oct 2025', '$20.00'),
  invoice('1 Oct 2025', '1 to 30 Sep 2025', '$20.00'),
];

export const invoicesPaymentFailed: InvoiceRow[] = invoices.map((row, index) =>
  index === 0 ? { ...row, status: { tone: 'danger', label: 'Payment failed' } } : row,
);

export const invoicesBlockLabels: InvoicesBlockLabels = {
  ...dataBlockLabels('Invoices'),
  title: 'Invoices',
  columns: { date: 'Date', period: 'Period', amount: 'Amount', status: 'Status' },
  download: 'PDF',
  downloadFor: row => `Invoice of ${row.date}, PDF`,
};

export const planOptions: PlanOption[] = [
  {
    value: 'hobby',
    name: 'Hobby',
    price: 'Free',
    notes: ['For personal or small projects'],
    features: [
      '1M operations a month',
      '7 days of usage data',
      'Unlimited seats and projects',
      'Every feature, SSO included',
    ],
  },
  {
    value: 'pro',
    name: 'Pro',
    price: '$10',
    notes: ['a month, plus $10 per 1M', 'For scaling APIs and teams'],
    features: [
      'Reserve 1M to 5B operations',
      '90 days of usage data',
      'Everything in Hobby',
      'Free for the first 30 days',
    ],
  },
  {
    value: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    notes: ['A contract for large companies'],
    features: [
      'Unlimited operations',
      '12 months of usage data',
      'Pricing that improves as you scale',
      'GraphQL support from The Guild',
    ],
  },
];

const cards = {
  visa: { name: 'Visa ending 4242', expires: 'Expires 08/2028' },
  mastercard: { name: 'Mastercard ending 4444', expires: 'Expires 11/2029' },
};

const cardField = {
  label: 'Card',
  secured: 'Secured by Stripe',
  placeholder: 'Card number          MM / YY     CVC',
  help: 'Card details go straight to Stripe. Hive never sees the full number.',
  error: 'Stripe couldn’t accept this card. Check the number, or use another card.',
  /** What the stand-in field holds in Figma's states: one Stripe takes and one it doesn't. */
  good: '4242 4242 4242 4242          08 / 28     123',
  bad: '4242 4242 4242 4241          08 / 28     123',
};

/** The wording of the Subscription and Manage subscription pages. */
export const subscription = {
  organization: org,
  overline: 'Organization',
  title: 'Subscription',
  cancel: 'Cancel',
  manage: 'Manage subscription',
  cantManage: 'Managing the subscription needs the Update billing permission.',
  ledes: {
    pro: `${org} is on Pro. The next invoice is $110.00, on 1 Dec.`,
    'pro trial': `${org} is trying Pro, free until 12 Dec. The first invoice is $110.00 that day.`,
    hobby: `${org} is on Hobby, which is free: 1M operations a month and 7 days of usage data.`,
    enterprise: `${org} is on an Enterprise contract. The Guild invoices it directly, so there are no invoices here.`,
    'limit reached': `${org} is on Pro and has used all 10M of this month’s operations. The next invoice is $110.00, on 1 Dec.`,
  },
  usage: {
    firstMonth: `This is ${org}’s first month of usage. Earlier months appear here once there are any.`,
  },
  invoices: {
    trial: `No invoices yet. The first one is issued when the free trial ends, on ${trialEnds}.`,
    hobby: 'Hobby is free, so there are no invoices.',
    showing: (shown: number, total: number) => `Showing ${shown} of ${total}`,
    loadMore: 'Load more',
  },
  payment: {
    title: 'Payment method',
    cards,
    billing: 'Billing details in Stripe',
    billingHref: 'https://example.com/billing',
    change: 'Change payment method',
    cantChange: 'Changing the payment method needs the Update billing permission.',
    rejected:
      'The last payment on this card was rejected. Change the card, or check with your bank.',
    dialog: {
      title: 'Change payment method',
      description: `${org} pays with Visa ending 4242. The new card replaces it, starting with the next invoice.`,
      submit: 'Save card',
      saving: 'Saving…',
      failed: `Couldn’t save the card. Nothing changed: ${org} still pays with Visa ending 4242.`,
      done: {
        title: 'Payment method updated',
        description: `${org} now pays with Mastercard ending 4444, starting with the next invoice.`,
      },
    },
  },
  atLimit: {
    title: 'At the limit',
    body: 'Hive stops collecting usage data for the rest of the month. Your GraphQL API keeps serving traffic: nothing is slowed or blocked. Collection starts again on the 1st.',
  },
  cardField,
  form: {
    title: 'Manage subscription',
    lede: 'Pick a plan and how many operations Hive collects each month. Changes apply right away.',
    back: 'Subscription',
    failed: 'Couldn’t load the plans. Nothing has changed on your subscription.',
    retry: 'Retry',
    plan: 'Plan',
    current: 'Current plan',
    onHobby: `${org} is on Hobby. Pick Pro to see what it would cost, or Enterprise to talk to The Guild.`,
    onEnterprise: `${org} is on an Enterprise contract. The plan and the limit are changed by The Guild, not here.`,
    volume: 'Reserved volume',
    volumeHelp:
      'How many operations Hive collects each month. At the limit Hive stops collecting usage until the next month; your GraphQL API isn’t affected.',
    volumeChanged: (now: number) =>
      `Now ${formatVolume(now)}. The new volume applies as soon as you update it.`,
    volumeField: 'Operations a month',
    volumeError: 'Use a number of operations, like 100M or 1.5B.',
    volumeBelowUsage: (millions: number) =>
      `${org} has already used ${usedVolume}M operations this month. At ${formatVolume(millions)}, Hive stops collecting usage until 1 Dec. Your GraphQL API isn’t affected.`,
    downgrade: `Downgrading cancels the Pro subscription now. The limit drops from 10M to 1M operations a month and Hive keeps 7 days of usage data, not 90. ${org} has used ${usedVolume}M this month, so Hive stops collecting usage until 1 Dec. Your GraphQL API isn’t affected.`,
    summary: 'Summary',
    trialHelp: `The first 30 days are free. The first invoice is on ${trialEnds}.`,
    downgradeHelp: 'Stripe prorates the final Pro invoice.',
    enterprise:
      'Enterprise is a contract shaped with The Guild: unlimited operations, 12 months of usage data and GraphQL support. Tell us about your traffic and we’ll come back with a plan. Contact us opens an email to contact@graphql-hive.com.',
    contactHref: 'mailto:contact@graphql-hive.com',
    discount: 'Discount code',
    discountPlaceholder: 'Optional',
    discountError: 'This code isn’t valid or has expired.',
    /** The code Figma's state has typed, which the stand-in turns down. */
    discountBad: 'LAUNCH50',
    sending: { upgrade: 'Upgrading…', volume: 'Updating…', downgrade: 'Downgrading…' },
    submit: {
      upgrade: 'Upgrade to Pro',
      volume: 'Update volume',
      downgrade: 'Downgrade to Hobby',
      contact: 'Contact us',
    },
    confirm: {
      title: `Downgrade ${org} to Hobby?`,
      body: `The Pro subscription is cancelled now. Hive stops collecting usage until 1 Dec, because ${org} has used more than Hobby’s 1M operations this month. You can upgrade again at any time.`,
    },
    note: {
      title: 'Reserved volume',
      body: 'Pick a little more than you expect to use, so Hive doesn’t stop collecting usage before the month ends. You pay for the volume you reserve, and you can change it at any time.',
    },
    toasts: {
      upgraded: {
        title: `${org} is on Pro`,
        description: `The free trial runs until ${trialEnds}. The first invoice is issued that day.`,
      },
      volume: (millions: number) => ({
        title: 'Reserved volume updated',
        description: `${org} now reserves ${formatVolume(millions)} operations a month. The next invoice is ${formatMoney(proTotal(millions))}.`,
      }),
      downgraded: {
        title: `${org} is on Hobby`,
        description: 'The limit is 1M operations a month and Hive keeps 7 days of usage data.',
      },
      failed: {
        title: 'Couldn’t upgrade to Pro',
        description: 'Nothing was charged. Try again in a moment.',
      },
    },
  },
};
