import type { ReactElement, ReactNode } from 'react';
import type { useRender } from '@base-ui/react/use-render';
import { Status, type StatusProps } from '@graphql-hive/honeycomb-primitives';
import { Sparkline } from '../../data/sparkline/sparkline';
import type { TableColumn, TableSort } from '../../data/table/table';
import type { DataBlockLabels } from '../block/data-block';
import { EntityList } from '../entity-list/entity-list';
import { entityListStyles } from '../entity-list/entity-list.css';
import { projectTargetsStyles as styles } from './project-targets.css';

export type ProjectTarget = {
  id: string;
  name: string;
  href: string;
  /** The router's link for the target, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
  /** The latest version's short hash. Left out for a target with no schema yet. */
  version?: string;
  /** When it was published and by whom: "12 min ago · Mira". */
  published?: string;
  /** How many subgraphs or services the latest version has. Left out for a Monolith. */
  units?: number;
  /** Requests in the period, already formatted: "3.4M". */
  requests: string;
  /** Requests over the period, oldest first. */
  trend: readonly number[];
  /** The latest check: "Passed", "Failed", "None in 30 days". */
  check: { tone: StatusProps['tone']; label: string };
};

export type ProjectTargetsLabels = {
  /** The block's name: "Targets". */
  title: string;
  /** The period the numbers cover, at the end of the block's head: "last 7 days". */
  period: string;
  searchPlaceholder: string;
  /** Names the search field for assistive technology. */
  search: string;
  clearSearch: string;
  /** The sort button, given the picked option's label: "Sort: Published". */
  sort: (label: string) => string;
  /** Names the view toggle, and its two sides. */
  view: string;
  list: string;
  grid: string;
  /** `units` is what a version is made of: "Subgraphs", or "Services" in a Stitching project. */
  columns: {
    target: string;
    version: string;
    published: string;
    units: string;
    requests: string;
    check: string;
  };
  /** What a target's trend line shows, for assistive technology. */
  trend: string;
  /** In place of a version and its date, for a target nothing was published to. */
  noVersion: string;
  noSchema: string;
  /** Two lines of a card: "15 subgraphs" and "1.2K requests in 7 days". */
  cardUnits: (count: number) => string;
  cardRequests: (target: ProjectTarget) => string;
  /** When the search finds nothing: "No target matches “prevew”." */
  noMatch: (search: string) => string;
  loadMore: string;
  block: DataBlockLabels;
};

export type ProjectTargetsProps = {
  view: 'list' | 'grid';
  onViewChange: (view: 'list' | 'grid') => void;
  /** A search with no match is `populated` with no `targets`. */
  state?: 'populated' | 'loading' | 'error';
  /** The targets this member can open, already searched and sorted. */
  targets: readonly ProjectTarget[];
  /** Shows what each version is made of. Off for a Monolith, which has no subgraphs. */
  showUnits?: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  /** The value of the picked option. */
  sort: string;
  onSortChange: (sort: string) => void;
  sortOptions: readonly { value: string; label: string }[];
  /** The column the picked sort orders by, marked in the table's head. */
  sortedBy?: { column: 'target' | 'published' | 'requests'; direction: TableSort['direction'] };
  /** Under the targets: "Showing 12 of 24". */
  count?: ReactNode;
  /** Shows Load more beside `count`. */
  onLoadMore?: () => void;
  /** The next targets are on their way. */
  loadingMore?: boolean;
  onRetry: () => void;
  labels: ProjectTargetsLabels;
};

const tableColumns = (
  labels: ProjectTargetsLabels,
  showUnits: boolean,
): TableColumn<ProjectTarget>[] => [
  { key: 'target', header: labels.columns.target, font: 'interface', value: target => target.name },
  {
    key: 'version',
    header: labels.columns.version,
    width: 64,
    font: 'code',
    tone: target => (target.version ? 'secondary' : 'tertiary'),
    value: target => target.version ?? labels.noVersion,
  },
  {
    key: 'published',
    header: labels.columns.published,
    width: 150,
    font: 'interface',
    tone: target => (target.published ? 'secondary' : 'tertiary'),
    value: target => target.published ?? labels.noSchema,
  },
  ...(showUnits
    ? [
        {
          key: 'units',
          header: labels.columns.units,
          width: 76,
          align: 'end',
          font: 'code',
          tone: 'secondary',
          value: target => target.units ?? labels.noVersion,
        } satisfies TableColumn<ProjectTarget>,
      ]
    : []),
  {
    key: 'requests',
    header: labels.columns.requests,
    width: 156,
    align: 'end',
    kind: 'custom',
    render: target => (
      <span className={styles.requests}>
        <Sparkline data={target.trend} width={80} label={labels.trend} />
        <span className={styles.requestsCount}>{target.requests}</span>
      </span>
    ),
  },
  {
    key: 'check',
    header: labels.columns.check,
    width: 124,
    kind: 'status',
    status: target => target.check,
  },
];

/**
 * Figma's Targets list: every target of a project that the member can open, as a table or as
 * cards, with its own search, sort and view toggle. The host searches, sorts and pages.
 */
export function ProjectTargets({
  state = 'populated',
  targets,
  showUnits = true,
  sortedBy,
  loadingMore = false,
  labels,
  ...rest
}: ProjectTargetsProps): ReactElement {
  return (
    <EntityList
      {...rest}
      state={state}
      items={targets}
      columns={tableColumns(labels, showUnits)}
      density="compact"
      sortedBy={sortedBy ? { key: sortedBy.column, direction: sortedBy.direction } : undefined}
      gridColumns={3}
      cardClassName={styles.cardContent}
      loadingCardClassName={styles.cardLoading}
      // The head belongs to the table: the grid view never shows it.
      headInGrid={false}
      loadingMore={loadingMore}
      labels={labels}
      card={target => (
        <>
          <span className={styles.cardVersion}>
            <span className={styles.cardHash}>{target.version ?? labels.noVersion}</span>
            <span className={entityListStyles.cardLine}>{target.published ?? labels.noSchema}</span>
          </span>
          {showUnits && target.units !== undefined ? (
            <span className={entityListStyles.cardLine}>{labels.cardUnits(target.units)}</span>
          ) : null}
          <span className={entityListStyles.cardLine}>{labels.cardRequests(target)}</span>
          <Sparkline data={target.trend} fill="area" width="fill" />
          <span className={styles.cardStatus}>
            <Status tone={target.check.tone}>{target.check.label}</Status>
          </span>
        </>
      )}
    />
  );
}
