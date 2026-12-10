import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useRender } from '@base-ui/react/use-render';
import {
  Button,
  Card,
  SearchField,
  SegmentedControl,
  Status,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { Sparkline } from '../../data/sparkline/sparkline';
import { Table, type TableColumn, type TableSort } from '../../data/table/table';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { Grid } from '../../layouts/grid/grid';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { BlockMessage } from '../block-message/block-message';
import { BlockSkeleton } from '../block/block-skeleton';
import { DataBlock, type DataBlockLabels } from '../block/data-block';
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

// `entry`, because an anchor has a `target` of its own.
type CardLinkProps = ComponentPropsWithoutRef<'a'> & { entry: ProjectTarget };

const CardLink = forwardRef<HTMLElement, CardLinkProps>(function CardLink(
  { entry, className, ...props },
  ref,
) {
  return useRender({
    defaultTagName: 'a',
    render: entry.render,
    ref,
    props: { ...props, href: entry.href, className: `${className ?? ''} ${styles.card}` },
  });
});

function TargetCard({
  target,
  showUnits,
  labels,
}: {
  target: ProjectTarget;
  showUnits: boolean;
  labels: ProjectTargetsLabels;
}): ReactElement {
  return (
    <Card render={<CardLink entry={target} />}>
      <span className={styles.cardContent}>
        <span className={styles.cardName}>{target.name}</span>
        <span className={styles.cardVersion}>
          <span className={styles.cardHash}>{target.version ?? labels.noVersion}</span>
          <span className={styles.cardLine}>{target.published ?? labels.noSchema}</span>
        </span>
        {showUnits && target.units !== undefined ? (
          <span className={styles.cardLine}>{labels.cardUnits(target.units)}</span>
        ) : null}
        <span className={styles.cardLine}>{labels.cardRequests(target)}</span>
        <Sparkline data={target.trend} fill="area" width="fill" />
        <span className={styles.cardStatus}>
          <Status tone={target.check.tone}>{target.check.label}</Status>
        </span>
      </span>
    </Card>
  );
}

const loadingCards = [0, 1, 2] as const;

/**
 * Figma's Targets list: every target of a project that the member can open, as a table or as
 * cards, with its own search, sort and view toggle. The host searches, sorts and pages.
 */
export function ProjectTargets({
  view,
  onViewChange,
  state = 'populated',
  targets,
  showUnits = true,
  search,
  onSearchChange,
  sort,
  onSortChange,
  sortOptions,
  sortedBy,
  count,
  onLoadMore,
  loadingMore = false,
  onRetry,
  labels,
}: ProjectTargetsProps): ReactElement {
  const sortLabel = sortOptions.find(option => option.value === sort)?.label ?? '';
  const loadMore = onLoadMore
    ? { label: labels.loadMore, onClick: onLoadMore, disabled: loadingMore }
    : undefined;
  const noMatch = state === 'populated' && targets.length === 0;
  const grid = view === 'grid';
  const cards = grid && !noMatch && state !== 'error';

  return (
    <div className={styles.root}>
      <ControlsRow
        leading={
          <div className={styles.search}>
            <SearchField
              variant="raised"
              placeholder={labels.searchPlaceholder}
              label={labels.search}
              clearLabel={labels.clearSearch}
              value={search}
              onValueChange={onSearchChange}
            />
          </div>
        }
        trailing={
          <>
            <DropdownButton
              align="end"
              items={[
                { type: 'radio', value: sort, onValueChange: onSortChange, options: sortOptions },
              ]}
            >
              {labels.sort(sortLabel)}
            </DropdownButton>
            <SegmentedControl
              aria-label={labels.view}
              value={view}
              onValueChange={value => onViewChange(value === 'grid' ? 'grid' : 'list')}
              options={[
                { value: 'list', label: labels.list, icon: 'list', iconOnly: true },
                { value: 'grid', label: labels.grid, icon: 'squares-four', iconOnly: true },
              ]}
            />
          </>
        }
      />
      {cards ? (
        <>
          <Grid columns={3} gap={8}>
            {state === 'loading'
              ? loadingCards.map(card => (
                  <Card key={card}>
                    <div className={styles.cardLoading}>
                      <BlockSkeleton kind="list" />
                    </div>
                  </Card>
                ))
              : targets.map(target => (
                  <TargetCard
                    key={target.id}
                    target={target}
                    showUnits={showUnits}
                    labels={labels}
                  />
                ))}
          </Grid>
          {state === 'populated' && (count || loadMore) ? (
            <div className={styles.footer}>
              <span className={styles.footerText}>{count}</span>
              {loadMore ? (
                <Button size="sm" disabled={loadMore.disabled} onClick={loadMore.onClick}>
                  {loadMore.label}
                </Button>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <DataBlock
          variant="panel"
          label={labels.title}
          // The head belongs to the table: the grid view never shows it.
          showHead={!grid}
          meta={state === 'populated' ? labels.period : undefined}
          state={state}
          onRetry={onRetry}
          labels={labels.block}
          message={
            noMatch && grid ? (
              <div className={styles.noMatch}>
                <BlockMessage>{labels.noMatch(search)}</BlockMessage>
              </div>
            ) : undefined
          }
        >
          <Table
            label={labels.title}
            density="compact"
            columns={tableColumns(labels, showUnits)}
            rows={targets}
            rowKey={target => target.id}
            rowHref={target => target.href}
            rowRender={target => target.render}
            sort={sortedBy ? { key: sortedBy.column, direction: sortedBy.direction } : undefined}
            empty={{ message: labels.noMatch(search) }}
            footer={count || loadMore ? { text: count, action: loadMore } : undefined}
          />
        </DataBlock>
      )}
    </div>
  );
}
