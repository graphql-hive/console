import { graphql } from '../__generated__';
import type { OrganizationSubscriptionQuery } from '../__generated__/graphql';
import type { PlanUsageProps } from '../../components/blocks/plan-usage/plan-usage';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { InvoiceRow } from '../../components/blocks/subscription/invoices-block';
import type { PriceRow } from '../../components/blocks/subscription/price-table';
import type { TimeSeriesSeriesProps } from '../../components/data/time-series/time-series';
import { formatCompact, formatDay, valueTicks } from '../charts';
import { capital } from '../labels';
import {
  formatMoney,
  formatVolume,
  priceRows,
  priceTotals,
  subscriptionWords as words,
  type Plan,
} from '../subscription';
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
const volume = (operations: number) => formatVolume(operations / million);

type Headline = Pick<PlanUsageProps, 'value' | 'caption' | 'change' | 'tone'>;

type SubscriptionPage = {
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
  const next = words.firstOf(monthOf(start + days * day));
  const headline: Headline =
    limit > 0
      ? {
          value: `${Math.min(100, Math.round((used / limit) * 100))}%`,
          caption: words.headline.of(formatCompact(used), volume(limit)),
          change: exceeded
            ? words.headline.paused(next)
            : used === 0
              ? words.headline.nothingYet
              : reaches === -1
                ? words.headline.onPace(formatCompact(pace ?? used))
                : words.headline.reaches(formatDay(start + reaches * day)),
          tone: used === 0 ? undefined : exceeded || reaches !== -1 ? 'danger' : 'success',
        }
      : {
          value: formatCompact(used),
          caption: words.headline.soFar,
          change: pace === undefined ? undefined : words.headline.onPace(formatCompact(pace)),
        };
  const chart: TimeSeriesSeriesProps = {
    label: words.month.label,
    series: [
      {
        label: words.month.used,
        color: 'accent',
        area: true,
        values: Array.from({ length: days }, (_, index) => climbed[index] ?? null),
      },
      ...(pace === undefined
        ? []
        : [
            {
              label: words.month.projected,
              color: 'accent',
              dashed: true,
              values: projected,
            } as const,
          ]),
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
            label: words.month.limit(plan, volume(limit)),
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
              label: words.month.paused,
              labelIn: 'legend',
            },
          ]
        : undefined,
    marks: [
      ...(used > 0 ? [{ at: today, value: used, color: 'accent' } as const] : []),
      ...(reaches === -1 ? [] : [{ at: reaches, value: limit, color: 'danger' } as const]),
    ],
    legendNote: exceeded ? words.month.unaffected : undefined,
    height: 123,
  };
  return { headline, chart, range: words.month.range(days, monthOf(start), now.getUTCFullYear()) };
}

type Months = OrganizationSubscriptionQuery['monthlyUsage'];

function monthsChart(usage: Months): { chart?: TimeSeriesSeriesProps; range: string } {
  // From the first month with usage, and seven at most, as Figma draws.
  const first = usage.findIndex(entry => entry.total > 0);
  const shown = first === -1 ? [] : usage.slice(Math.max(first, usage.length - 7));
  const last = shown.at(-1);
  if (shown.length < 2 || !last) {
    return { range: last ? words.months.of(monthOf(last.date), last.date.slice(0, 4)) : '' };
  }
  const top = Math.max(...shown.map(entry => entry.total));
  const step = 10 ** Math.floor(Math.log10(top)) / 2;
  const yMax = Math.ceil((top * 1.1) / (step * 4)) * step * 4;
  return {
    range: words.months.range(monthOf(shown[0]!.date), monthOf(last.date), last.date.slice(0, 4)),
    chart: {
      label: words.months.label,
      kind: 'bars',
      series: [
        { label: words.months.series, color: 'accent', values: shown.map(entry => entry.total) },
      ],
      yMax,
      yTicks: valueTicks(yMax, yMax / 4, formatCompact),
      xTicks: shown.map((entry, index) => ({
        at: (index + 0.5) / shown.length,
        label: monthOf(entry.date),
      })),
      formatPoint: index => {
        const entry = shown[index];
        return entry ? words.months.of(monthOf(entry.date), entry.date.slice(0, 4)) : '';
      },
      formatValue: formatCompact,
      legendNote: words.months.inProgress(
        new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(
          new Date(last.date),
        ),
      ),
      height: 193,
    },
  };
}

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
        name: words.card(capital(method.brand), method.last4),
        expires: words.cardExpires(String(method.expMonth).padStart(2, '0'), method.expYear),
      }
    : undefined;
  const millions = limit / million;
  const retention = words.days(organization.usageRetentionInDays);
  const kept = words.stats.retention(retention);
  const invoice = next ? words.nextInvoice(formatMoney(next.amount), dateOf(next.date)) : '';
  const month = monthChart(used, limit, exceeded, now, capital(plan));
  const months = monthsChart(data.monthlyUsage);
  return {
    plan,
    canSee: organization.viewerCanDescribeBilling,
    canManage: organization.viewerCanModifyBilling,
    lede:
      plan === 'enterprise'
        ? words.lede.enterprise(org)
        : exceeded
          ? words.lede.exceeded(org, capital(plan), volume(limit), invoice)
          : plan === 'pro'
            ? words.lede.pro(org, invoice)
            : words.lede.hobby(org, volume(limit), retention),
    stats:
      plan === 'pro'
        ? [
            words.stats.pro.plan(formatMoney(next?.amount ?? 0), volume(limit)),
            words.stats.pro.invoice(
              next ? { amount: formatMoney(next.amount), day: longDateOf(next.date) } : undefined,
              card?.name,
            ),
            words.stats.pro.limit(volume(limit)),
            kept,
          ]
        : plan === 'hobby'
          ? [
              words.stats.hobby.plan,
              words.stats.hobby.invoice,
              words.stats.hobby.limit(volume(limit)),
              kept,
            ]
          : [
              words.stats.enterprise.plan,
              words.stats.enterprise.invoices,
              words.stats.enterprise.limit,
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
      period: words.period(
        new Date(entry.periodStart).getUTCDate(),
        longDateOf(new Date(new Date(entry.periodEnd).getTime() - day).toISOString()),
      ),
      amount: formatMoney(entry.amount),
      status: words.invoiceStatus[entry.status],
      href: entry.pdfLink ?? '#',
    })),
  };
}
