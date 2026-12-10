import type { ReactElement, ReactNode } from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Banner, CodeLabel } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableLabel, type TableStatus } from '../../data/table/table';
import { FilterRow, type FilterRowProps } from '../../filters/filter-row/filter-row';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import type { BlockMessageProps } from '../block-message/block-message';
import { Block, type BlockProps } from '../block/block';
import { historyStyles as styles } from './history.css';

export type VersionRow = {
  id: string;
  /** The version's short id: "8f3a2c1". */
  version: string;
  /** "Live", "Composes", "Didn't compose". */
  status: TableStatus;
  /** What the version changed, in a few words: "4 safe changes". */
  changes: ReactNode;
  /** How the version came about: "Published" and the subgraphs, or "Promoted from" and the target. */
  origin: { kind: string; labels?: readonly TableLabel[] };
  author: string;
  commit?: string;
  /** "Today 14:02", "19 Nov". */
  when: string;
  href?: string;
  /** The router's link for the version, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type VersionsBlockLabels = {
  /** The block's name: "Versions". */
  title: string;
  columns: {
    version: string;
    status: string;
    changes: string;
    origin: string;
    author: string;
    commit: string;
    when: string;
  };
  /** What went wrong and what it didn't touch. */
  error: ReactNode;
  retry: string;
  loadMore: string;
};

export type VersionsBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  state?: 'list' | 'loading' | 'error';
  /** Newest first. */
  versions: readonly VersionRow[];
  /** The Filter button and its chips, over the list. */
  filter?: FilterRowProps;
  /** Under the list: "Showing the latest 10". */
  showing?: ReactNode;
  /** Leave it out when every version is shown. */
  onLoadMore?: () => void;
  loadingMore?: boolean;
  /** In place of the rows when the filters leave none. */
  empty?: { message: ReactNode; action?: BlockMessageProps['action'] };
  onRetry: () => void;
  labels: VersionsBlockLabels;
};

function Origin({ kind, labels = [] }: VersionRow['origin']): ReactElement {
  return (
    <span className={styles.origin}>
      <span className={styles.originKind}>{kind}</span>
      {labels.map(({ label, ...look }) => (
        <CodeLabel key={label} {...look}>
          {label}
        </CodeLabel>
      ))}
    </span>
  );
}

function columns(labels: VersionsBlockLabels['columns']): TableColumn<VersionRow>[] {
  return [
    {
      key: 'version',
      header: labels.version,
      width: 80,
      font: 'code',
      tone: 'tertiary',
      value: row => row.version,
    },
    { key: 'status', header: labels.status, width: 130, kind: 'status', status: row => row.status },
    {
      key: 'changes',
      header: labels.changes,
      font: 'interface',
      tone: 'primary',
      value: row => row.changes,
    },
    {
      key: 'origin',
      header: labels.origin,
      width: 300,
      kind: 'custom',
      render: row => <Origin {...row.origin} />,
    },
    {
      key: 'author',
      header: labels.author,
      width: 100,
      font: 'interface',
      tone: 'secondary',
      value: row => row.author,
    },
    {
      key: 'commit',
      header: labels.commit,
      width: 90,
      font: 'code',
      tone: 'secondary',
      value: row => row.commit,
    },
    {
      key: 'when',
      header: labels.when,
      width: 100,
      align: 'end',
      font: 'interface',
      tone: 'secondary',
      value: row => row.when,
    },
  ];
}

/**
 * Figma's Versions block on History: every schema version of a target, newest first, each a link
 * to its page. A failed load takes the block's place with a Banner.
 */
export function VersionsBlock({
  state = 'list',
  versions,
  filter,
  showing,
  onLoadMore,
  loadingMore = false,
  empty,
  onRetry,
  labels,
  variant = 'panel',
  ...style
}: VersionsBlockProps): ReactElement {
  if (state === 'error') {
    return (
      <Banner tone="danger" action={{ label: labels.retry, onClick: onRetry }}>
        {labels.error}
      </Banner>
    );
  }
  const loading = state === 'loading';
  return (
    <div className={styles.versions}>
      {filter ? <ControlsRow leading={<FilterRow {...filter} />} /> : null}
      <Block {...style} variant={variant} label={labels.title}>
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={versions}
          rowKey={row => row.id}
          rowHref={row => row.href}
          rowRender={row => row.render}
          loading={loading ? 6 : undefined}
          empty={empty}
          footer={
            loading || versions.length === 0 || (!showing && !onLoadMore)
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
