import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import {
  Table,
  type TableColumn,
  type TableStatus,
  type TableTextTone,
} from '../../data/table/table';
import { FilterRow, type FilterRowProps } from '../../filters/filter-row/filter-row';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import type { BlockMessageProps } from '../block-message/block-message';
import { Block, type BlockProps } from '../block/block';
import { proposalsStyles as styles } from './proposals.css';

export type ProposalRow = {
  id: string;
  title: string;
  /** "Draft", "Ready for review", "Awaiting implementation", "Implemented", "Canceled". */
  stage: TableStatus;
  /** The subgraphs the proposal changes. Left out on a Monolith. */
  subgraphs?: readonly string[];
  author: string;
  /** "Composes", "Doesn't compose". */
  composition: { label: string; tone?: TableTextTone };
  /** "2 hr ago", "19 Nov". */
  updated: string;
  href?: string;
  /** The router's link for the proposal, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type ProposalsBlockLabels = {
  /** The block's name: "Proposals". */
  title: string;
  columns: {
    proposal: string;
    stage: string;
    /** "Subgraphs", or "Services" on a Stitching project. Leave it out on a Monolith. */
    subgraphs?: string;
    author: string;
    composition: string;
    updated: string;
  };
  loadMore: string;
};

export type ProposalsBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'list' | 'loading';
  /** Most recently updated first. */
  proposals: readonly ProposalRow[];
  /** The Filter button and its chips, over the list. */
  filter?: FilterRowProps;
  /** Under the list: "6 active proposals", "3 of 6 active proposals". */
  showing?: ReactNode;
  /** Leave it out when every proposal is shown. */
  onLoadMore?: () => void;
  loadingMore?: boolean;
  /** In place of the rows when the filters leave none. */
  empty?: { message: ReactNode; action?: BlockMessageProps['action'] };
  labels: ProposalsBlockLabels;
};

function columns(labels: ProposalsBlockLabels['columns']): TableColumn<ProposalRow>[] {
  return [
    {
      key: 'proposal',
      header: labels.proposal,
      font: 'interface',
      tone: 'primary',
      value: row => row.title,
    },
    { key: 'stage', header: labels.stage, width: 190, kind: 'status', status: row => row.stage },
    ...(labels.subgraphs
      ? [
          {
            key: 'subgraphs',
            header: labels.subgraphs,
            width: 240,
            kind: 'labels' as const,
            labels: (row: ProposalRow) =>
              (row.subgraphs ?? []).map(label => ({ label, icon: 'package' as const })),
          },
        ]
      : []),
    {
      key: 'author',
      header: labels.author,
      width: 110,
      font: 'interface',
      tone: 'secondary',
      value: row => row.author,
    },
    {
      key: 'composition',
      header: labels.composition,
      width: 140,
      font: 'interface',
      tone: row => row.composition.tone ?? 'secondary',
      value: row => row.composition.label,
    },
    {
      key: 'updated',
      header: labels.updated,
      width: 100,
      align: 'end',
      font: 'interface',
      tone: 'secondary',
      value: row => row.updated,
    },
  ];
}

/** Figma's Proposals block: the proposals on a target, each a link to its page. */
export function ProposalsBlock({
  state = 'list',
  proposals,
  filter,
  showing,
  onLoadMore,
  loadingMore = false,
  empty,
  labels,
  variant = 'panel',
  ...style
}: ProposalsBlockProps): ReactElement {
  const loading = state === 'loading';
  return (
    <div className={styles.proposals}>
      {filter ? <ControlsRow leading={<FilterRow {...filter} />} /> : null}
      <Block {...style} variant={variant} label={labels.title}>
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={proposals}
          rowKey={row => row.id}
          rowHref={row => row.href}
          rowRender={row => row.render}
          loading={loading ? 6 : undefined}
          empty={empty}
          footer={
            loading || proposals.length === 0 || (!showing && !onLoadMore)
              ? undefined
              : {
                  text: showing,
                  action: onLoadMore
                    ? { label: labels.loadMore, onClick: onLoadMore, disabled: loadingMore }
                    : undefined,
                }
          }
        />
      </Block>
    </div>
  );
}
