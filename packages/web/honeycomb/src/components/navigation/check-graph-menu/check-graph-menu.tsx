import type { ReactElement } from 'react';
import type { MenuItemEntry, StatusProps } from '@graphql-hive/honeycomb-primitives';
import { DropdownButton, type DropdownButtonProps } from '../dropdown-button/dropdown-button';

export type CheckGraph = {
  id: string;
  /** "Default graph", or a contract's name. */
  name: string;
  /** Why it passed or failed: "2 unapproved breaking changes". */
  reason: string;
  /** The result, as a dot and a word: Failed, Passed. */
  result: { tone: NonNullable<StatusProps['tone']>; label: string };
};

export type CheckGraphMenuProps = Pick<DropdownButtonProps, 'variant' | 'align'> & {
  /** The target's own graph, always first. */
  defaultGraph: CheckGraph;
  /** The target's contracts. The ones that failed are listed first. */
  contracts: readonly CheckGraph[];
  /** The `id` of the graph being looked at. */
  value: string;
  onValueChange: (id: string) => void;
  labels: {
    /** The heading over the contracts: "Contracts". */
    contracts: string;
  };
};

const entry = (
  graph: CheckGraph,
  value: string,
  onValueChange: (id: string) => void,
): MenuItemEntry => ({
  label: graph.name,
  subtitle: graph.reason,
  status: graph.result,
  typeLabel: graph.result.label,
  current: graph.id === value,
  onSelect: () => onValueChange(graph.id),
});

/**
 * Picks which graph of a check or a version to look at: the default graph or one of its contracts,
 * each with its result and the reason. A target with no contracts has one graph, so there is
 * nothing to pick and nothing is drawn.
 */
export function CheckGraphMenu({
  defaultGraph,
  contracts,
  value,
  onValueChange,
  labels,
  variant,
  align,
}: CheckGraphMenuProps): ReactElement | null {
  if (contracts.length === 0) {
    return null;
  }
  const failedFirst = [
    ...contracts.filter(graph => graph.result.tone === 'danger'),
    ...contracts.filter(graph => graph.result.tone !== 'danger'),
  ];
  const picked = [defaultGraph, ...contracts].find(graph => graph.id === value) ?? defaultGraph;
  return (
    <DropdownButton
      size="sm"
      variant={variant}
      align={align}
      items={[
        entry(defaultGraph, value, onValueChange),
        {
          type: 'group',
          label: labels.contracts,
          count: contracts.length,
          items: failedFirst.map(graph => entry(graph, value, onValueChange)),
        },
      ]}
    >
      {picked.name}
    </DropdownButton>
  );
}
