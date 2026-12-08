import { useState } from 'react';
import type { CardProps } from '../card/card';
import type { DashboardSize } from '../dashboard/dashboard';
import type { MenuItems } from '../menu/menu';
import { blockLabels, cardStyleOptions, dashboardSizeOptions, dashboardText } from './labels';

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
};

/** Hive's default organization dashboard, as Figma's Edit layout screen draws it. */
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
    variant: 'open',
    sizes: ['m', 'l', 'full'],
    filter: true,
    insights: true,
  },
  {
    id: 'latency',
    name: 'Checkout p95 latency',
    size: 'm',
    variant: 'open',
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
  { id: 'members', name: 'Members', size: 's', variant: 'open', sizes: ['s', 'm'] },
  { id: 'usage', name: 'Usage', size: 'm', variant: 'open', sizes: ['m', 'l'] },
  { id: 'settings', name: 'Settings', size: 's', variant: 'tray', sizes: ['s', 'm'] },
  { id: 'exports', name: 'Exports', size: 's', variant: 'open', sizes: ['s', 'm'] },
];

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
