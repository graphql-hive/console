import type { ReactElement, ReactNode } from 'react';
import { Banner, CodeLabel, Row, type MenuItems } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { Block, type BlockProps } from '../block/block';
import { contractsBlockStyles as styles } from './contracts-block.css';

export type ContractRow = {
  id: string;
  /** The name gateways fetch the contract by: "public-api". */
  name: string;
  includedTags: readonly string[];
  excludedTags: readonly string[];
  /** What happens to types nothing reaches: "Removed", "Kept". */
  unreachable: string;
  /** "12 Mar 2026". */
  created: string;
  /** What can be done with it, in the menu at the row's end. */
  menu?: MenuItems;
};

export type ContractsBlockLabels = {
  /** The block's name: "Contracts". */
  title: string;
  columns: {
    contract: string;
    included: string;
    excluded: string;
    unreachable: string;
    created: string;
    /** Names the menu column for assistive technology. */
    actions: string;
  };
  /** In a tags cell with no tags: "None". */
  noTags: string;
  /** Names a row's menu button: "Actions for public-api". */
  menu: (name: string) => string;
  empty: { title: string; body: ReactNode; action: string };
  /** Under the headings while the list loads: "Loading contracts…" */
  loading: string;
  /** What went wrong and what it didn't touch. */
  error: ReactNode;
  retry: string;
};

export type ContractsBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'list' | 'empty' | 'loading' | 'error';
  contracts: readonly ContractRow[];
  /** Starts a new contract, from the empty list. Leave it out for someone who can't create one. */
  onCreate?: () => void;
  onRetry: () => void;
  labels: ContractsBlockLabels;
};

function ContractTags({ tags, none }: { tags: readonly string[]; none: string }): ReactElement {
  return tags.length === 0 ? (
    <span className={styles.none}>{none}</span>
  ) : (
    <Row gap={1} align="stretch" wrap render={<span />}>
      {tags.map(tag => (
        <CodeLabel key={tag}>{tag}</CodeLabel>
      ))}
    </Row>
  );
}

function columns(labels: ContractsBlockLabels): TableColumn<ContractRow>[] {
  return [
    {
      key: 'name',
      header: labels.columns.contract,
      width: 170,
      font: 'code',
      value: row => row.name,
    },
    {
      key: 'included',
      header: labels.columns.included,
      kind: 'custom',
      render: row => <ContractTags tags={row.includedTags} none={labels.noTags} />,
    },
    {
      key: 'excluded',
      header: labels.columns.excluded,
      kind: 'custom',
      render: row => <ContractTags tags={row.excludedTags} none={labels.noTags} />,
    },
    {
      key: 'unreachable',
      header: labels.columns.unreachable,
      width: 150,
      tone: 'secondary',
      value: row => row.unreachable,
    },
    {
      key: 'created',
      header: labels.columns.created,
      width: 120,
      tone: 'secondary',
      value: row => row.created,
    },
    {
      key: 'actions',
      header: labels.columns.actions,
      width: 72,
      kind: 'action',
      menu: { label: row => labels.menu(row.name), items: row => row.menu ?? [] },
    },
  ];
}

/**
 * Figma's Contracts block: a target's contracts, each with the tags that make it and a menu of
 * what can be done with it. A failed load takes the block's place with a Banner.
 */
export function ContractsBlock({
  state = 'list',
  contracts,
  onCreate,
  onRetry,
  labels,
  ...style
}: ContractsBlockProps): ReactElement {
  if (state === 'error') {
    return (
      <Banner tone="danger" action={{ label: labels.retry, onClick: onRetry }}>
        {labels.error}
      </Banner>
    );
  }
  return (
    <Block {...style} label={labels.title}>
      {state === 'empty' ? (
        <EmptyState
          size="block"
          title={labels.empty.title}
          action={onCreate ? { label: labels.empty.action, onClick: onCreate } : undefined}
        >
          {labels.empty.body}
        </EmptyState>
      ) : (
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels)}
          rows={state === 'loading' ? [] : contracts}
          rowKey={row => row.id}
          empty={state === 'loading' ? { message: labels.loading } : undefined}
        />
      )}
    </Block>
  );
}
