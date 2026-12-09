import type { ReactElement, ReactNode } from 'react';
import { Table, type TableColumn } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { tokensBlockStyles } from './tokens-block.css';

export type TokenKindRow = {
  /** The kind of token: "Organization", "CDN". */
  kind: string;
  /** What it is for: "CI across projects, gateway usage reporting, SCIM". */
  use: ReactNode;
  /** Where to make one, worded for the page this sits on: "This page". */
  where: ReactNode;
};

export type WhichTokenBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  rows: readonly TokenKindRow[];
  labels: {
    /** The block's name: "Which token?" */
    title: string;
    columns: { kind: string; use: string; where: string };
  };
};

/** Figma's Which token block: the kinds of token, what each is for and where it lives. */
export function WhichTokenBlock({ rows, labels, ...style }: WhichTokenBlockProps): ReactElement {
  const columns: TableColumn<TokenKindRow>[] = [
    {
      key: 'kind',
      header: labels.columns.kind,
      width: 160,
      kind: 'custom',
      render: row => <span className={tokensBlockStyles.title}>{row.kind}</span>,
    },
    {
      key: 'use',
      header: labels.columns.use,
      width: 260,
      kind: 'custom',
      render: row => <span className={tokensBlockStyles.quiet}>{row.use}</span>,
    },
    {
      key: 'where',
      header: labels.columns.where,
      kind: 'custom',
      render: row => <span className={tokensBlockStyles.quiet}>{row.where}</span>,
    },
  ];
  return (
    <Block {...style} label={labels.title}>
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns}
        rows={rows}
        rowKey={row => row.kind}
      />
    </Block>
  );
}
