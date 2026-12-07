import type { StatGroupEntry } from '../stat-group/stat-group';
import { latencyStats, trafficStats } from './insights';
import { trendDown, trendSteady, trendUp } from './metrics';

const trends = [trendUp, trendUp, trendSteady, trendDown];

/** The stat groups Figma presets: Traffic and Latency on Insights, a client's page, saved filters. */
export const statGroups: Record<string, StatGroupEntry[]> = {
  traffic: [...trafficStats],
  latency: [...latencyStats],
  client: [
    {
      label: 'Requests',
      value: '146.2K',
      change: '↑ 2.4%',
      tone: 'success',
      caption: 'in this range',
    },
    {
      label: 'Per minute',
      value: '14.5',
      change: '↑ 2.4%',
      tone: 'success',
      caption: 'average RPM',
    },
    { label: 'Operations', value: '38', change: '2 new', caption: 'distinct, by hash' },
    {
      label: 'Versions',
      value: '6',
      change: '1 new',
      tone: 'danger',
      caption: 'seen in this range',
    },
  ],
  'saved-filters': [
    {
      label: 'Filters',
      value: '6',
      change: '1 new this month',
      tone: 'success',
      caption: 'yours and shared',
    },
    {
      label: 'Shared',
      value: '4',
      change: '2 private',
      tone: 'success',
      caption: 'visible to everyone here',
    },
    {
      label: 'Views',
      value: '212',
      change: '84 on the top filter',
      caption: 'times a filter was opened',
    },
    {
      label: 'Used by alerts',
      value: '2',
      change: '2 alert rules',
      tone: 'danger',
      caption: 'can’t be deleted while in use',
    },
  ],
};

/** Traffic with a week of each stat under it. */
export const statsWithTrends: StatGroupEntry[] = trafficStats.map((stat, index) => ({
  ...stat,
  trend: trends[index],
  trendLabel: `${stat.label} over the last 7 days`,
}));

/** Traffic with a fifth stat. */
export const statsFive: StatGroupEntry[] = [
  ...trafficStats,
  { label: 'Clients', value: '38', change: '2 new', caption: 'sent a request' },
];

/** A target that has never reported usage. */
export const statsNoUsage: StatGroupEntry[] = trafficStats.map(({ label }) => ({
  label,
  value: '–',
  change: 'No data yet',
}));

/** A range with no requests in it. */
export const statsNoData: StatGroupEntry[] = trafficStats.map(({ label }, index) =>
  index === 3
    ? { label, value: '–', change: 'no requests' }
    : { label, value: '0', change: 'in this range' },
);

/** Stats that stretch a cell: a long number, a long change and a long caption. */
export const statsEdge: StatGroupEntry[] = [
  {
    label: 'Requests in every region',
    value: '1,204.8M',
    change: '↑ 1,204.2% since the launch',
    tone: 'success',
    caption: 'total served across four regions and two contracts',
  },
  { label: 'Per minute', value: '177' },
  { label: 'Operations', value: '311', caption: 'distinct, by hash' },
];
