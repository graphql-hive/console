import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableStatus } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { proposalsStyles as styles } from './proposals.css';

export type ProposalCheckRow = {
  id: string;
  /** The subgraph the check ran for. Left out on a Monolith. */
  subgraph?: string;
  /** "Passed", "Failed". */
  result: TableStatus;
  /** The check's short id and when it ran: "e7b40d2 · Today 14:02". */
  check: string;
  /** "4 safe changes", "Composition failed, 1 error". */
  found: ReactNode;
  href?: string;
  /** The router's link for the check, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type ProposalChecksProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'default' | 'loading';
  /** Newest first. */
  checks: readonly ProposalCheckRow[];
  /** Under the table: when checks run, and how CI attaches its own. */
  note?: ReactNode;
  labels: {
    /** The block's name: "Checks on this proposal". */
    title: string;
    /** `subgraph` is "Subgraph", or "Service" on a Stitching project. Leave it out on a Monolith. */
    columns: { subgraph?: string; result: string; check: string; found: string };
  };
};

function columns(
  labels: ProposalChecksProps['labels']['columns'],
): TableColumn<ProposalCheckRow>[] {
  return [
    ...(labels.subgraph
      ? [
          {
            key: 'subgraph',
            header: labels.subgraph,
            kind: 'labels' as const,
            labels: (row: ProposalCheckRow) =>
              row.subgraph ? [{ label: row.subgraph, icon: 'package' as const }] : [],
          },
        ]
      : []),
    { key: 'result', header: labels.result, width: 130, kind: 'status', status: row => row.result },
    {
      key: 'check',
      header: labels.check,
      width: labels.subgraph ? 220 : undefined,
      font: 'code',
      tone: 'secondary',
      value: row => row.check,
    },
    {
      key: 'found',
      header: labels.found,
      width: 130,
      font: 'interface',
      tone: 'secondary',
      value: row => row.found,
    },
  ];
}

/** Figma's Checks on this proposal: every schema check attached to it, each a link to the check. */
export function ProposalChecks({
  state = 'default',
  checks,
  note,
  labels,
  variant = 'open',
  ...style
}: ProposalChecksProps): ReactElement {
  return (
    <Block
      {...style}
      variant={variant}
      label={labels.title}
      count={state === 'loading' ? undefined : checks.length}
      loading={state === 'loading'}
    >
      <Stack gap={2.5}>
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={checks}
          rowKey={row => row.id}
          rowHref={row => row.href}
          rowRender={row => row.render}
        />
        {note ? <p className={styles.quietNote}>{note}</p> : null}
      </Stack>
    </Block>
  );
}
