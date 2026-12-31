import type { PlanUsageProps } from '../components/blocks/plan-usage/plan-usage';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import { formatCompact, formatDay, valueTicks } from './charts';

const day = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 10, 1);
const days = 30;
/** 21 Nov, the day Figma draws as today. */
const today = 20;
const million = 1_000_000;

// A month that climbs on weekdays and nearly rests at weekends, ending on `total` on `last`.
const climb = (total: number, last: number): number[] => {
  const weights = Array.from({ length: last + 1 }, (_, index): number =>
    index === 0 ? 0 : new Date(start + index * day).getUTCDay() % 6 === 0 ? 0.15 : 1,
  );
  const sum = weights.reduce((all, weight) => all + weight, 0) || 1;
  let running = 0;
  return weights.map(weight => Math.round((running += (weight / sum) * total)));
};

type UsageState = {
  /** Operations used by today. */
  used: number;
  /** The plan's limit and its name. Without it the plan has no limit. */
  limit?: { value: number; label: string };
  /** Where the month is heading by its last day. */
  pace?: number;
  /** The day collection paused, counted from 0. */
  pausedOn?: number;
  yMax: number;
  headline: Pick<PlanUsageProps, 'value' | 'caption' | 'change' | 'tone'>;
  legendNote?: string;
};

const pro = { value: 10 * million, label: 'Pro plan limit · 10M' };

const states = {
  populated: {
    used: 5.3 * million,
    limit: pro,
    pace: 7.6 * million,
    yMax: 12 * million,
    headline: { value: '53%', caption: '5.3M of 10M', change: 'on pace for 7.6M', tone: 'success' },
  },
  'near-limit': {
    used: 8.4 * million,
    limit: pro,
    pace: 12.4 * million,
    yMax: 12 * million,
    headline: {
      value: '84%',
      caption: '8.4M of 10M',
      change: 'reaches the limit around 25 Nov',
      tone: 'danger',
    },
  },
  'over-limit': {
    used: 10 * million,
    limit: pro,
    pausedOn: 16,
    yMax: 12 * million,
    headline: {
      value: '100%',
      caption: '10M of 10M',
      change: 'paused since 17 Nov, resumes 1 Dec',
      tone: 'danger',
    },
    legendNote: 'Your API traffic isn’t affected.',
  },
  'no-usage': {
    used: 0,
    limit: { value: million, label: 'Hobby plan limit · 1M' },
    yMax: 1.2 * million,
    headline: { value: '0%', caption: '0 of 1M', change: 'no operations yet this month' },
  },
  unlimited: {
    used: 5.3 * million,
    pace: 7.6 * million,
    yMax: 8 * million,
    headline: { value: '5.3M', caption: 'operations so far', change: 'on pace for 7.6M' },
  },
} satisfies Record<string, UsageState>;

export type UsageStateName = keyof typeof states;
export const usageStateNames = Object.keys(states) as UsageStateName[];

/** The headline of Figma's Content / Usage against your plan, for each of its states. */
export const usageHeadline = (state: UsageStateName): UsageState['headline'] =>
  states[state].headline;

/** The ranges the block's chip offers, with the first one in use. */
export const usageRanges = ['This month', 'Last month', 'Last 3 months'].map(
  (label, index) =>
    ({
      type: 'action',
      id: label,
      label,
      current: index === 0,
      onSelect: () => undefined,
    }) as const,
);

/** The month chart of the same block: used to today, projected after, the limit and the pause. */
export const usageChart = (name: UsageStateName): TimeSeriesSeriesProps => {
  const state: UsageState = states[name];
  const limit = state.limit?.value;
  const paused = state.pausedOn;
  const rising = climb(state.used, paused ?? today);
  const used = Array.from({ length: days }, (_, index) =>
    index > today ? null : (rising[index] ?? state.used),
  );
  const perDay = state.pace === undefined ? 0 : (state.pace - state.used) / (days - 1 - today);
  const projected = Array.from({ length: days }, (_, index) =>
    state.pace === undefined || index < today
      ? null
      : Math.min(limit ?? Infinity, Math.round(state.used + (index - today) * perDay)),
  );
  const reaches = limit === undefined ? -1 : projected.indexOf(limit);
  const pauses = paused ?? (reaches === -1 ? undefined : reaches);

  return {
    label: 'Operations used this month against the plan’s limit',
    series: [
      { label: 'Used', color: 'accent', area: true, values: used },
      ...(state.pace === undefined
        ? []
        : [{ label: 'Projected', color: 'accent', dashed: true, values: projected } as const]),
    ],
    yMax: state.yMax,
    yTicks: valueTicks(state.yMax, state.yMax / 4, formatCompact),
    xTicks: [2, 6, 10, 15, 19, 23, 27].map(index => ({
      at: index / (days - 1),
      label: formatDay(start + index * day),
    })),
    formatPoint: index => formatDay(start + index * day),
    formatValue: formatCompact,
    threshold: state.limit ? { ...state.limit, tone: 'neutral', labelIn: 'legend' } : undefined,
    bands:
      pauses === undefined
        ? undefined
        : [
            {
              from: pauses,
              to: days - 1,
              tone: 'danger',
              label: 'Collection paused',
              labelIn: 'legend',
            },
          ],
    marks: [
      ...(state.used > 0 ? [{ at: today, value: state.used, color: 'accent' } as const] : []),
      ...(reaches === -1 ? [] : [{ at: reaches, value: limit!, color: 'danger' } as const]),
    ],
    legendNote: state.legendNote,
    // With the 12px over the plot, the x labels and the legend, the chart is Figma's 190px.
    height: 123,
  };
};
