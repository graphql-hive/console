import { useState } from 'react';
import type { CardProps, MenuItems } from '@graphql-hive/honeycomb-primitives';
import type { DashboardSize } from '../components/blocks/editing/dashboard/dashboard';
import { blockCatalog, catalogBlock } from './block-picker';
import {
  blockLabels,
  capital,
  cardStyleOptions,
  dashboardSizeOptions,
  dashboardText,
  numberWord,
  plural,
} from './labels';

type Variant = NonNullable<CardProps['variant']>;

/** Where one block sits on the dashboard and what it may become. */
export type DashboardPlacement = {
  id: string;
  name: string;
  size: DashboardSize;
  variant: Variant;
  /** The sizes the block allows. */
  sizes: readonly DashboardSize[];
  /** Needs attention is always on the dashboard: no Swap or Remove. */
  system?: boolean;
  /** Blocks without a filter can't edit one. */
  filter?: boolean;
  /** Blocks with an Insights page can open it. */
  insights?: boolean;
  /** Which block of the catalog it is, when it was added from the picker. */
  kind?: string;
};

/** The row a block is in, counted from 1, when the blocks fill rows of four quarters in order. */
export function rowOf(layout: readonly DashboardPlacement[], id: string): number {
  const quarters = { s: 1, m: 2, l: 3, full: 4 } as const;
  let row = 1;
  let used = 0;
  for (const block of layout) {
    const width = quarters[block.size];
    if (used + width > 4) {
      row += 1;
      used = 0;
    }
    used += width;
    if (block.id === id) {
      return row;
    }
  }
  return row;
}

/** Hive's default organization dashboard, as Figma's Screen / Org dashboard draws it. */
export const defaultDashboard: DashboardPlacement[] = [
  {
    id: 'attention',
    name: 'Needs attention',
    size: 'm',
    variant: 'panel',
    sizes: ['s', 'm', 'l'],
    system: true,
  },
  {
    id: 'week',
    name: 'This week',
    size: 'm',
    variant: 'open',
    sizes: ['m', 'l', 'full'],
    filter: true,
    insights: true,
  },
  {
    id: 'requests',
    name: 'Requests by project',
    size: 'full',
    variant: 'panel',
    sizes: ['m', 'l', 'full'],
    filter: true,
    insights: true,
  },
  {
    id: 'latency',
    name: 'Checkout · p95 latency',
    size: 'm',
    variant: 'tray',
    sizes: ['m', 'l', 'full'],
    filter: true,
    insights: true,
  },
  {
    id: 'clients',
    name: 'Clients',
    size: 's',
    variant: 'open',
    sizes: ['s', 'm'],
    filter: true,
    insights: true,
  },
  { id: 'members', name: 'Members', size: 's', variant: 'panel', sizes: ['s', 'm'] },
  { id: 'usage', name: 'Usage', size: 'm', variant: 'open', sizes: ['s', 'm', 'l'] },
  { id: 'exports', name: 'Exports', size: 's', variant: 'open', sizes: ['s', 'm'] },
  { id: 'settings', name: 'Settings', size: 's', variant: 'open', sizes: ['s', 'm'] },
];

// Where each block sits when all of them are shown, in rows of four quarters.
const everyBlock: Record<string, [DashboardSize, Variant]> = {
  attention: ['m', 'panel'],
  'stat-group': ['m', 'open'],
  chart: ['m', 'tray'],
  usage: ['m', 'open'],
  projects: ['full', 'panel'],
  operations: ['full', 'tray'],
  targets: ['m', 'panel'],
  history: ['m', 'open'],
  activity: ['m', 'open'],
  checks: ['m', 'panel'],
  members: ['s', 'panel'],
  clients: ['s', 'open'],
  tokens: ['s', 'panel'],
  tickets: ['s', 'open'],
  unused: ['m', 'tray'],
  deprecated: ['s', 'tray'],
  alert: ['s', 'panel'],
  exports: ['s', 'open'],
  settings: ['s', 'open'],
};

/** One of every block of the catalog. A block the rows above don't place follows them. */
export const everyBlockDashboard: DashboardPlacement[] = [
  ...Object.keys(everyBlock),
  ...blockCatalog.flatMap(group => group.blocks.map(block => block.id)),
].flatMap((id, index, ids) => {
  const listed = catalogBlock(id);
  if (!listed || ids.indexOf(id) !== index) {
    return [];
  }
  const [size, variant] = everyBlock[id] ?? [listed.block.sizes[0]!, 'open'];
  return {
    id,
    kind: id,
    name: listed.block.title,
    size,
    variant,
    sizes: listed.block.sizes,
    system: listed.block.system,
    filter: listed.group.scoped,
    insights: listed.group.scoped,
  };
});

type BlockMenuActions = {
  onSwap: () => void;
  onEditFilter: () => void;
  insightsHref: string;
  onSizeChange: (size: DashboardSize) => void;
  onVariantChange: (variant: Variant) => void;
  onRemove: () => void;
  /** Takes back the last change to the layout. Off when there is none. */
  canUndo: boolean;
  onUndo: () => void;
};

/** Figma's DashboardBlockMenu: the rows of the menu on a block head while editing the dashboard. */
export const dashboardBlockMenu = (
  block: DashboardPlacement,
  actions: BlockMenuActions,
): MenuItems => [
  !block.system && { label: dashboardText.swap, icon: 'caret-up-down', onSelect: actions.onSwap },
  block.filter && {
    label: dashboardText.editFilter,
    icon: 'funnel-simple',
    onSelect: actions.onEditFilter,
  },
  block.insights && {
    label: dashboardText.openInInsights,
    icon: 'arrow-up-right',
    href: actions.insightsHref,
  },
  {
    label: dashboardText.undo,
    icon: 'clock-counter-clockwise',
    disabled: !actions.canUndo,
    onSelect: actions.onUndo,
  },
  { type: 'divider' },
  {
    type: 'radio',
    label: dashboardText.size,
    value: block.size,
    onValueChange: size => actions.onSizeChange(size as DashboardSize),
    options: dashboardSizeOptions.filter(option =>
      block.sizes.includes(option.value as DashboardSize),
    ),
  },
  { type: 'divider' },
  {
    type: 'radio',
    label: blockLabels.cardStyle,
    value: block.variant,
    onValueChange: variant => actions.onVariantChange(variant as Variant),
    options: cardStyleOptions,
  },
  !block.system && { type: 'divider' },
  !block.system && {
    label: dashboardText.remove,
    icon: 'x',
    tone: 'danger',
    onSelect: actions.onRemove,
  },
];

/**
 * Holds a layout the way the app will, and remembers each change made while editing so the last
 * one can be taken back. `forget` drops the changes, as leaving Edit layout does.
 */
export function useDashboardLayout(start: DashboardPlacement[]) {
  const [layout, setLayout] = useState(start);
  const [changes, setChanges] = useState<DashboardPlacement[][]>([]);
  return {
    layout,
    // Keeps the layout it replaces, so Undo can bring it back.
    setLayout: (next: DashboardPlacement[]) => {
      setChanges([...changes, layout]);
      setLayout(next);
    },
    // Without remembering it, as a change made outside Edit layout is.
    replace: setLayout,
    canUndo: changes.length > 0,
    undo: () => {
      const last = changes.at(-1);
      if (last) {
        setLayout(last);
        setChanges(changes.slice(0, -1));
      }
    },
    forget: () => setChanges([]),
  };
}

/** What the dashboard says of what nectar answers, made from its names and counts. */
export const dashboardWords = {
  lede: {
    noProjects: 'No projects yet. Create one to start publishing schemas.',
    quiet: 'Nothing needs you. Every project is quiet.',
    need: (needing: number) =>
      `${capital(numberWord(needing))} ${needing === 1 ? 'project needs' : 'projects need'} you.`,
    others: (need: string, quiet: number) =>
      `${need} The other ${numberWord(quiet)} ${quiet === 1 ? 'is' : 'are'} quiet.`,
  },
  week: {
    requests: 'Requests',
    served: 'total served',
    operations: 'Operations',
    byHash: 'distinct, by hash',
    success: 'Success rate',
    noErrors: 'no GraphQL errors',
    points: (points: string) => `${points} pts`,
    latency: 'p95 latency',
    faster: '19 in 20 are faster',
  },
  members: {
    resend: 'Resend',
    admins: (count: number) => plural(count, 'admin'),
    viewers: (count: number) => plural(count, 'viewer'),
    custom: (count: number) => `${count} in custom roles`,
    expires: (days: number) =>
      days > 1
        ? `expires in ${days} days`
        : days === 1
          ? 'expires tomorrow'
          : days === 0
            ? 'expires today'
            : `expired ${plural(-days, 'day')} ago`,
    more: (count: number) => `+ ${count} more in Members`,
  },
  otherClients: (count: number) => plural(count, 'other'),
};
