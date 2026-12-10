import type { ReactElement, ReactNode } from 'react';
import { CodeLabel } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';

export type FederationRow = {
  /** The subgraph that wrote the directive. Leave out for one the supergraph carries. */
  subgraph?: string;
  /** The directive as the schema writes it: `@key(fields: "id")`. */
  directive: string;
  /** The directive in plain words. */
  meaning: ReactNode;
};

export type FederationTableLabels = {
  /** Names the table for assistive technology. */
  table: string;
  subgraph: string;
  directives: string;
  meaning: string;
  /** Stands in for a subgraph on a directive that passes through composition: "supergraph". */
  supergraph: string;
};

export type FederationTableProps = {
  labels: FederationTableLabels;
  rows: readonly FederationRow[];
};

/** A type's or a field's Federation directives, one per row, each said in plain words. */
export function FederationTable({ labels, rows }: FederationTableProps): ReactElement {
  const columns: TableColumn<FederationRow>[] = [
    {
      key: 'subgraph',
      header: labels.subgraph,
      kind: 'labels',
      width: 140,
      labels: row => [
        row.subgraph === undefined
          ? { label: labels.supergraph }
          : { label: row.subgraph, icon: 'package' },
      ],
    },
    {
      key: 'directive',
      header: labels.directives,
      kind: 'custom',
      width: 300,
      render: row => (
        <CodeLabel tone="info" dot={false}>
          {row.directive}
        </CodeLabel>
      ),
    },
    {
      key: 'meaning',
      header: labels.meaning,
      font: 'interface',
      value: row => row.meaning,
    },
  ];
  return (
    <Table
      label={labels.table}
      columns={columns}
      rows={rows}
      rowKey={row => `${row.subgraph ?? ''} ${row.directive}`}
    />
  );
}
