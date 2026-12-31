import type { ReactElement, ReactNode } from 'react';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableStatus } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { historyStyles as styles } from './history.css';

export type VersionSubgraphRow = {
  name: string;
  /** "Updated", "Added", "Removed". */
  change: TableStatus;
  /** The subgraph's own versions, before and after: "c19e44d → 8b0f2a7". */
  version: string;
  /** "4 changes", "service URL changed". */
  changes: ReactNode;
};

export type VersionSubgraphsProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'default' | 'loading';
  /** The subgraphs this version changed. */
  subgraphs: readonly VersionSubgraphRow[];
  /** Under the table: "13 subgraphs didn't change." */
  note?: ReactNode;
  labels: {
    /** The block's name: "Subgraphs". */
    title: string;
    columns: { subgraph: string; change: string; version: string; changes: string };
  };
};

function columns(
  labels: VersionSubgraphsProps['labels']['columns'],
): TableColumn<VersionSubgraphRow>[] {
  return [
    {
      key: 'subgraph',
      header: labels.subgraph,
      kind: 'labels',
      labels: row => [{ label: row.name, icon: 'package' }],
    },
    { key: 'change', header: labels.change, width: 130, kind: 'status', status: row => row.change },
    {
      key: 'version',
      header: labels.version,
      width: 220,
      font: 'code',
      tone: 'secondary',
      value: row => row.version,
    },
    {
      key: 'changes',
      header: labels.changes,
      width: 130,
      font: 'interface',
      tone: 'secondary',
      value: row => row.changes,
    },
  ];
}

/** Figma's Subgraphs block on a version: the subgraphs it changed, and how many it left alone. */
export function VersionSubgraphs({
  state = 'default',
  subgraphs,
  note,
  labels,
  variant = 'open',
  ...style
}: VersionSubgraphsProps): ReactElement {
  return (
    <Block
      {...style}
      variant={variant}
      label={labels.title}
      count={state === 'loading' ? undefined : subgraphs.length}
      loading={state === 'loading'}
    >
      <Stack gap={2.5}>
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={subgraphs}
          rowKey={row => row.name}
        />
        {note ? <p className={styles.note}>{note}</p> : null}
      </Stack>
    </Block>
  );
}
