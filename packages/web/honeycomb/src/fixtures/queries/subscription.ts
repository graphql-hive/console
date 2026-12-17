import { graphql } from '../__generated__';
import type { OrganizationSubscriptionQuery } from '../__generated__/graphql';
import type { PlanUsageProps } from '../../components/blocks/plan-usage/plan-usage';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { InvoiceRow } from '../../components/blocks/subscription/invoices-block';
import type { PriceRow } from '../../components/blocks/subscription/price-table';
import type { TimeSeriesSeriesProps } from '../../components/data/time-series/time-series';
import { formatCompact, formatDay, valueTicks } from '../charts';
import { formatMoney, formatVolume, priceRows, priceTotals, type Plan } from '../subscription';
import { dateOf, longDateOf } from './format';

/** An organization's plan, how it pays, its invoices and what it has used, month by month. */
export const OrganizationSubscriptionDocument = graphql(`
  query OrganizationSubscription($organizationSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      plan
      monthlyOperationsLimit
      isMonthlyOperationsLimitExceeded
      usageRetentionInDays
      viewerCanDescribeBilling
      viewerCanModifyBilling
      billingConfiguration {
        hasPaymentIssues
        paymentMethod {
          brand
          last4
          expMonth
          expYear
        }
        invoices {
          id
          date
          periodStart
          periodEnd
          amount
          status
          pdfLink
        }
        upcomingInvoice {
          id
          date
          amount
        }
      }
    }
    monthlyUsage(selector: { organizationSlug: $organizationSlug }) {
      date
      total
    }
  }
`);

export const UpgradeToProDocument = graphql(`
  mutation UpgradeToPro($input: UpgradeToProInput!) {
    upgradeToPro(input: $input) {
      newPlan
    }
  }
`);

export const DowngradeToHobbyDocument = graphql(`
  mutation DowngradeToHobby($input: DowngradeToHobbyInput!) {
    downgradeToHobby(input: $input) {
      newPlan
    }
  }
`);

export const UpdateReservedVolumeDocument = graphql(`
  mutation UpdateReservedVolume(
    $selector: OrganizationSelectorInput!
    $monthlyLimits: RateLimitInput!
  ) {
    updateOrgRateLimit(selector: $selector, monthlyLimits: $monthlyLimits) {
      id
      monthlyOperationsLimit
    }
  }
`);

const million = 1_000_000;
const day = 24 * 3_600_000;
const month = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const monthOf = (moment: number | string) => month.format(new Date(moment));
const capital = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
const volume = (operations: number) => formatVolume(operations / million);

type Headline = Pick<PlanUsageProps, 'value' | 'caption' | 'change' | 'tone'>;

export type SubscriptionPage = {
  plan: Plan;
  canSee: boolean;
  canManage: boolean;
  lede: string;
  stats: StatGroupEntry[];
  usage: {
    headline: Headline;
    month: TimeSeriesSeriesProps;
    /** One bar a month. Nothing in an organization's first month of usage. */
    months?: TimeSeriesSeriesProps;
    range: { month: string; months: string };
  };
  price?: { rows: PriceRow[]; total: { label: string; value: string } };
  card?: { name: string; expires: string };
  rejected: boolean;
  invoices: InvoiceRow[];
};

const invoiceStatus = {
  PAID: { tone: 'success', label: 'Paid' },
  OPEN: { tone: 'danger', label: 'Payment failed' },
  UNCOLLECTIBLE: { tone: 'danger', label: 'Payment failed' },
  DRAFT: { tone: 'neutral', label: 'Draft' },
  VOID: { tone: 'neutral', label: 'Void' },
} as const;

/**
 * The month so far, day by day. The API counts a month as one number, so the days climb to it on
 * weekdays and nearly rest at weekends, as Figma draws the chart.
 */
function monthChart(used: number, limit: number, exceeded: boolean, now: Date, plan: string) {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const days = Math.round((Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - start) / day);
  const today = now.getUTCDate() - 1;
  const weights = Array.from({ length: today + 1 }, (_, index) =>
    new Date(start + index * day).getUTCDay() % 6 === 0 ? 0.15 : 1,
  );
  const sum = weights.reduce((all, weight) => all + weight, 0);
  let running = 0;
  const climbed = weights.map(weight => Math.round((running += (weight / sum) * used)));
  const elapsed = (now.getTime() - start) / (days * day);
  const pace = exceeded || used === 0 || elapsed === 0 ? undefined : Math.round(used / elapsed);
  const left = days - 1 - today;
  const cap = limit > 0 ? limit : Infinity;
  const projected = Array.from({ length: days }, (_, index) =>
    pace === undefined || index < today || left === 0
      ? null
      : Math.min(cap, Math.round(used + ((index - today) / left) * (pace - used))),
  );
  const reaches = limit > 0 && pace !== undefined ? projected.indexOf(limit) : -1;
  const top = Math.max(limit, pace ?? 0, used, 4);
  const step = 10 ** Math.floor(Math.log10(top)) / 2;
  const yMax = Math.ceil((top * 1.15) / (step * 4)) * step * 4;
  const next = `1 ${monthOf(start + days * day)}`;
  const headline: Headline =
    limit > 0
      ? {
          value: `${Math.min(100, Math.round((used / limit) * 100))}%`,
          caption: `${formatCompact(used)} of ${volume(limit)}`,
          change: exceeded
            ? `paused, resumes ${next}`
            : used === 0
              ? 'no operations yet this month'
              : reaches === -1
                ? `on pace for ${formatCompact(pace ?? used)}`
                : `reaches the limit around ${formatDay(start + reaches * day)}`,
          tone: used === 0 ? undefined : exceeded || reaches !== -1 ? 'danger' : 'success',
        }
      : {
          value: formatCompact(used),
          caption: 'operations so far',
          change: pace === undefined ? undefined : `on pace for ${formatCompact(pace)}`,
        };
  const chart: TimeSeriesSeriesProps = {
    label: 'Operations used this month against the plan’s limit',
    series: [
      {
        label: 'Used',
        color: 'accent',
        area: true,
        values: Array.from({ length: days }, (_, index) => climbed[index] ?? null),
      },
      ...(pace === undefined
        ? []
        : [{ label: 'Projected', color: 'accent', dashed: true, values: projected } as const]),
    ],
    yMax,
    yTicks: valueTicks(yMax, yMax / 4, formatCompact),
    xTicks: [2, 6, 10, 15, 19, 23, 27].map(index => ({
      at: index / (days - 1),
      label: formatDay(start + index * day),
    })),
    formatPoint: index => formatDay(start + index * day),
    formatValue: formatCompact,
    threshold:
      limit > 0
        ? {
            value: limit,
            label: `${plan} plan limit · ${volume(limit)}`,
            tone: 'neutral',
            labelIn: 'legend',
          }
        : undefined,
    // The API says that collection is paused and not since when, so the band starts today.
    bands:
      exceeded || reaches !== -1
        ? [
            {
              from: exceeded ? today : reaches,
              to: days - 1,
              tone: 'danger',
              label: 'Collection paused',
              labelIn: 'legend',
            },
          ]
        : undefined,
    marks: [
      ...(used > 0 ? [{ at: today, value: used, color: 'accent' } as const] : []),
      ...(reaches === -1 ? [] : [{ at: reaches, value: limit, color: 'danger' } as const]),
    ],
    legendNote: exceeded ? 'Your API traffic isn’t affected.' : undefined,
    height: 123,
  };
  return { headline, chart, range: `1 to ${days} ${monthOf(start)} ${now.getUTCFullYear()}` };
}

type Months = OrganizationSubscriptionQuery['monthlyUsage'];

function monthsChart(usage: Months): { chart?: TimeSeriesSeriesProps; range: string } {
  // From the first month with usage, and seven at most, as Figma draws.
  const first = usage.findIndex(entry => entry.total > 0);
  const shown = first === -1 ? [] : usage.slice(Math.max(first, usage.length - 7));
  const last = shown.at(-1);
  if (shown.length < 2 || !last) {
    return { range: last ? `${monthOf(last.date)} ${last.date.slice(0, 4)}` : '' };
  }
  const top = Math.max(...shown.map(entry => entry.total));
  const step = 10 ** Math.floor(Math.log10(top)) / 2;
  const yMax = Math.ceil((top * 1.1) / (step * 4)) * step * 4;
  return {
    range: `${monthOf(shown[0]!.date)} to ${monthOf(last.date)} ${last.date.slice(0, 4)}`,
    chart: {
      label: 'Operations collected each month',
      kind: 'bars',
      series: [
        { label: 'Operations collected', color: 'accent', values: shown.map(entry => entry.total) },
      ],
      yMax,
      yTicks: valueTicks(yMax, yMax / 4, formatCompact),
      xTicks: shown.map((entry, index) => ({
        at: (index + 0.5) / shown.length,
        label: monthOf(entry.date),
      })),
      formatPoint: index => {
        const entry = shown[index];
        return entry ? `${monthOf(entry.date)} ${entry.date.slice(0, 4)}` : '';
      },
      formatValue: formatCompact,
      legendNote: `${new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(last.date))} is still in progress`,
      height: 193,
    },
  };
}

const stat = (label: string, value: string, change: string, caption: string): StatGroupEntry => ({
  label,
  value,
  change,
  caption,
});

/** An organization's subscription as its page draws it, each plan with the blocks it has. */
export function toSubscription(
  data: OrganizationSubscriptionQuery | undefined,
  now: Date,
): SubscriptionPage | undefined {
  const organization = data?.organizationBySlug;
  if (!organization) {
    return undefined;
  }
  const org = organization.slug;
  const plan = organization.plan.toLowerCase() as Plan;
  const limit = organization.monthlyOperationsLimit;
  const exceeded = organization.isMonthlyOperationsLimitExceeded;
  const used = data.monthlyUsage.at(-1)?.total ?? 0;
  const billing = organization.billingConfiguration;
  const next = billing.upcomingInvoice;
  const method = billing.paymentMethod;
  const card = method
    ? {
        name: `${capital(method.brand)} ending ${method.last4}`,
        expires: `Expires ${String(method.expMonth).padStart(2, '0')}/${method.expYear}`,
      }
    : undefined;
  const millions = limit / million;
  const retention = `${organization.usageRetentionInDays} days`;
  const kept = stat('Retention', retention, 'of usage data', 'set by the plan');
  const invoice = next
    ? ` The next invoice is ${formatMoney(next.amount)}, on ${dateOf(next.date)}.`
    : '';
  const month = monthChart(used, limit, exceeded, now, capital(plan));
  const months = monthsChart(data.monthlyUsage);
  return {
    plan,
    canSee: organization.viewerCanDescribeBilling,
    canManage: organization.viewerCanModifyBilling,
    lede:
      plan === 'enterprise'
        ? `${org} is on an Enterprise contract. The Guild invoices it directly, so there are no invoices here.`
        : exceeded
          ? `${org} is on ${capital(plan)} and has used all ${volume(limit)} of this month’s operations.${invoice}`
          : plan === 'pro'
            ? `${org} is on Pro.${invoice}`
            : `${org} is on Hobby, which is free: ${volume(limit)} operations a month and ${retention} of usage data.`,
    stats:
      plan === 'pro'
        ? [
            stat(
              'Plan',
              'Pro',
              `${formatMoney(next?.amount ?? 0)} a month`,
              `base price, ${volume(limit)} operations`,
            ),
            stat(
              'Next invoice',
              next ? formatMoney(next.amount) : 'None',
              next ? longDateOf(next.date) : 'not issued yet',
              card ? `charged to ${card.name}` : 'no card on file',
            ),
            stat('Operations limit', volume(limit), 'a month', 'the reserved volume'),
            kept,
          ]
        : plan === 'hobby'
          ? [
              stat('Plan', 'Hobby', 'free', 'no card needed'),
              stat('Next invoice', 'None', 'Hobby is never invoiced', 'upgrade to Pro for more'),
              stat('Operations limit', volume(limit), 'a month', 'fixed on Hobby'),
              kept,
            ]
          : [
              stat('Plan', 'Enterprise', 'a contract with The Guild', 'changed by The Guild'),
              stat('Invoices', 'By contract', 'sent by The Guild', 'not listed here'),
              stat('Operations limit', 'Unlimited', 'a month', 'set in the contract'),
              kept,
            ],
    usage: {
      headline: month.headline,
      month: month.chart,
      months: months.chart,
      range: { month: month.range, months: months.range },
    },
    price:
      plan === 'pro'
        ? { rows: priceRows.pro(millions), total: priceTotals.pro(millions) }
        : plan === 'hobby'
          ? { rows: priceRows.hobby(), total: priceTotals.hobby() }
          : undefined,
    card,
    rejected: billing.hasPaymentIssues,
    invoices: (billing.invoices ?? []).map(entry => ({
      id: entry.id,
      date: longDateOf(entry.date),
      // A period ends where the next one starts, so its last day is the day before.
      period: `${new Date(entry.periodStart).getUTCDate()} to ${longDateOf(
        new Date(new Date(entry.periodEnd).getTime() - day).toISOString(),
      )}`,
      amount: formatMoney(entry.amount),
      status: invoiceStatus[entry.status],
      href: entry.pdfLink ?? '#',
    })),
  };
}
