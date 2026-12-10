import type { InstanceOperationsBlockLabels } from '../components/blocks/instance/instance-operations-block';
import type { InstanceOrganizationsBlockLabels } from '../components/blocks/instance/instance-organizations-block';
import type { InstanceTotalsBlockLabels } from '../components/blocks/instance/instance-totals-block';
import type { TimeSeriesSeriesProps } from '../components/data/time-series/time-series';
import type { DateRangeText } from '../components/filters/date-range-menu/date-range-menu';
import {
  chartStart,
  dayTicks,
  formatCompact,
  formatDay,
  formatTime,
  requestsHourly,
  valueTicks,
} from './charts';
import { toMoment } from './dates';
import { dataBlockLabels } from './labels';

/** The wording of Figma's Screen / Manage instance. */
export const manageInstance = {
  overline: 'Instance',
  title: 'Manage instance',
  lede: 'Every organization on this Hive instance and what each has used in the period you pick. Only instance admins can open this page.',
  closed: 'Back to where you came from',
  period: 'Period',
  rangesSearch: 'Filter ranges',
  rangesEmpty: 'No range matches. Type a number to pick your own.',
  copied: (name: string) => `Copied the ID of ${name}`,
  couldNotLoad: {
    ...dataBlockLabels('Instance stats'),
    title: 'Instance stats',
    error: 'Couldn’t load the instance stats.',
  },
};

export const instanceTotalsLabels: InstanceTotalsBlockLabels = {
  ...dataBlockLabels('Totals'),
  title: 'Totals',
};

export const instanceOperationsLabels: InstanceOperationsBlockLabels = {
  ...dataBlockLabels('Collected operations'),
  title: 'Collected operations',
  noData: 'No operations were collected in this period.',
};

export const instanceOrganizationsLabels: InstanceOrganizationsBlockLabels = {
  ...dataBlockLabels('Organizations'),
  title: 'Organizations',
  columns: {
    name: 'Organization',
    id: 'ID',
    owner: 'Owner',
    users: 'Users',
    projects: 'Projects',
    targets: 'Targets',
    schemaPushes: 'Schema pushes',
    persistedOperations: 'Persisted ops',
    collectedOperations: 'Collected ops',
  },
  none: 'No organizations match the filters.',
  copyId: name => `Copy the ID of ${name}`,
};

/** One organization as the instance counts it over a week. */
export type InstanceOrganizationFixture = {
  id: string;
  name: string;
  owner: string;
  users: number;
  projects: number;
  targets: number;
  schemaPushes: number;
  persistedOperations: number;
  collectedOperations: number;
};

export type InstanceCount = Exclude<keyof InstanceOrganizationFixture, 'id' | 'name' | 'owner'>;

/** The five options the app shows as checkboxes: only organizations with at least one of these. */
export const instanceFilters: readonly { id: InstanceCount; label: string }[] = [
  { id: 'projects', label: 'With projects' },
  { id: 'targets', label: 'With targets' },
  { id: 'schemaPushes', label: 'With schema pushes' },
  { id: 'persistedOperations', label: 'With persisted ops' },
  { id: 'collectedOperations', label: 'With collected ops' },
];

/** The stats of Totals, in Figma's order. */
export const instanceTotals: readonly { id: InstanceCount | 'organizations'; label: string }[] = [
  { id: 'users', label: 'Users' },
  { id: 'organizations', label: 'Organizations' },
  { id: 'projects', label: 'Projects' },
  { id: 'targets', label: 'Targets' },
  { id: 'schemaPushes', label: 'Schema pushes' },
  { id: 'persistedOperations', label: 'Persisted ops' },
  { id: 'collectedOperations', label: 'Collected ops' },
];

// A small seeded generator, so every load draws the same organizations.
const seeded = (seed: number) => () => {
  seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
  return seed / 4_294_967_296;
};

const random = seeded(44);
const hex = (length: number) =>
  Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join('');
const restOfId = () => `-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}`;

// The rows Figma draws.
const drawn: InstanceOrganizationFixture[] = [
  ['3f2a9c1e', 'the-guild', 'user@the-guild.dev', 48, 18, 61, 4210, 31_200, 612_000_000],
  ['9b7d04a2', 'acme', 'ada@example.com', 212, 37, 104, 6902, 44_000, 401_000_000],
  ['c41e88f0', 'hive-labs', 'lin@example.com', 9, 4, 11, 388, 2140, 96_400_000],
  ['7a05d3bc', 'acme-labs', 'sam@example.com', 3, 1, 2, 27, 0, 1_800_000],
  ['e6f19c57', 'bea-waggle', 'kit@example.com', 1, 1, 1, 4, 0, 0],
].map(([start, name, owner, ...counts]) => {
  const [users, projects, targets, schemaPushes, persistedOperations, collectedOperations] =
    counts as number[];
  return {
    id: `${start}${restOfId()}`,
    name: name as string,
    owner: owner as string,
    users: users!,
    projects: projects!,
    targets: targets!,
    schemaPushes: schemaPushes!,
    persistedOperations: persistedOperations!,
    collectedOperations: collectedOperations!,
  };
});

const firsts = ['amber', 'birch', 'cedar', 'delta', 'ember', 'fjord', 'grove', 'harbor'];
const seconds = ['api', 'cloud', 'commerce', 'data', 'games', 'health', 'media', 'studio'];
const owners = ['ada', 'bo', 'cy', 'dee', 'eli', 'flo', 'gus', 'hal', 'ivy', 'jo', 'kit', 'lin'];

const INSTANCE_SIZE = 312;

/** Every organization on the instance: Figma's five rows, then generated ones to reach its 312. */
export const instanceOrganizations: InstanceOrganizationFixture[] = [
  ...drawn,
  ...Array.from({ length: INSTANCE_SIZE - drawn.length }, (_, index) => {
    const projects = Math.floor(random() ** 2 * 6);
    const round = Math.floor(index / (firsts.length * seconds.length));
    const name = `${firsts[index % firsts.length]}-${seconds[Math.floor(index / firsts.length) % seconds.length]}`;
    return {
      id: `${hex(8)}${restOfId()}`,
      name: round > 0 ? `${name}-${round + 1}` : name,
      owner: `${owners[index % owners.length]}${index + 1}@example.com`,
      users: 1 + Math.floor(random() ** 3 * 12),
      projects,
      targets: projects * (1 + Math.floor(random() * 4)),
      schemaPushes: projects > 0 ? Math.floor(random() ** 2 * 60) : 0,
      persistedOperations: projects > 0 && random() < 0.3 ? Math.floor(random() * 200) : 0,
      collectedOperations:
        projects > 0 && random() < 0.55 ? Math.floor(random() ** 4 * 1_500_000) : 0,
    };
  }),
];

/** An instance where no organization has both persisted and collected operations. */
export const instanceOrganizationsApart = instanceOrganizations.filter(
  organization => organization.persistedOperations === 0 || organization.collectedOperations === 0,
);

const grouped = new Intl.NumberFormat('en-US');

/** A count as Figma writes it: "4,210" up to 9,999, then "31.2K". */
export const formatCount = (value: number): string =>
  value < 10_000 ? grouped.format(value) : formatCompact(value);

const day = 24 * 60 * 60 * 1000;
const hour = 60 * 60 * 1000;
const WEEK = 7;

/** How many days a range covers, at least one hour. */
export const rangeDays = (range: DateRangeText): number => {
  const from = toMoment(range.from);
  const to = toMoment(range.to);
  return from && to ? Math.max(1 / 24, (to.getTime() - from.getTime()) / day) : WEEK;
};

// What is counted over the period. The rest is what the organization holds today.
const overPeriod: readonly InstanceCount[] = [
  'schemaPushes',
  'persistedOperations',
  'collectedOperations',
];

/** The organization's counts over a period of this many days. */
export const overDays = (
  organization: InstanceOrganizationFixture,
  days: number,
): InstanceOrganizationFixture => ({
  ...organization,
  ...Object.fromEntries(
    overPeriod.map(key => [key, Math.round((organization[key] * days) / WEEK)]),
  ),
});

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number): { yMax: number; step: number } => {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(nice => nice * power >= rough)! * power;
  return { yMax: step * 4, step };
};

const weekShape = requestsHourly.requests;
const weekSum = weekShape.reduce((sum, value) => sum + value, 0);

// Hourly points up to two weeks, daily ones past that.
const HOURLY_UP_TO = 14;

/**
 * The operations collected over the last `days` days, `total` in all, in the shape of Figma's week
 * of requests. Undefined when there is nothing to draw.
 */
export const collectedOperationsChart = (
  total: number,
  days: number,
  period: string,
): TimeSeriesSeriesProps | undefined => {
  if (total <= 0) {
    return undefined;
  }
  const hours = Math.max(1, Math.round(days * 24));
  const hourly = Array.from({ length: hours }, (_, index) => weekShape[index % weekShape.length]!);
  const byDay = days > HOURLY_UP_TO;
  const shape = byDay
    ? Array.from({ length: Math.round(days) }, (_, index) =>
        hourly.slice(index * 24, index * 24 + 24).reduce((sum, value) => sum + value, 0),
      )
    : hourly;
  const scale = total / ((weekSum * days) / WEEK);
  const values = shape.map(value => Math.round(value * scale));
  const { yMax, step } = ceiling(Math.max(...values));
  const start = chartStart + WEEK * day - hours * hour;
  const wholeDays = Math.max(1, Math.round(days));
  return {
    label: `${instanceOperationsLabels.title}, ${period}`,
    kind: 'area',
    series: [{ label: instanceOperationsLabels.title, color: 'accent', values }],
    yMax,
    yTicks: valueTicks(yMax, step, formatCompact),
    xTicks: days >= 1 ? dayTicks(start, wholeDays, Math.ceil(wholeDays / WEEK)) : undefined,
    formatPoint: index =>
      byDay
        ? formatDay(start + index * day)
        : `${formatDay(start + index * hour)}, ${formatTime(start + index * hour)}`,
    formatValue: formatCompact,
    height: 267,
    legend: false,
  };
};
