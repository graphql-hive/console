import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Button, Card, SearchField, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableSort } from '../../data/table/table';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { Grid } from '../../layouts/grid/grid';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { BlockMessage } from '../block-message/block-message';
import { BlockSkeleton } from '../block/block-skeleton';
import { DataBlock, type DataBlockLabels } from '../block/data-block';
import { entityListStyles as styles } from './entity-list.css';

export type EntityListItem = {
  id: string;
  name: string;
  href: string;
  /** The router's link, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
};

export type EntityListLabels = {
  /** The block's name: "Projects". */
  title: string;
  /** The period the numbers cover, at the end of the block's head: "last 7 days". */
  period: string;
  searchPlaceholder: string;
  /** Names the search field for assistive technology. */
  search: string;
  clearSearch: string;
  /** The sort button, given the picked option's label: "Sort: Requests". */
  sort: (label: string) => string;
  /** Names the view toggle, and its two sides. */
  view: string;
  list: string;
  grid: string;
  /** When the search finds nothing: "No project matches “paymnts”." */
  noMatch: (search: string) => string;
  loadMore: string;
  block: DataBlockLabels;
};

export type EntityListProps<Item extends EntityListItem> = {
  view: 'list' | 'grid';
  onViewChange: (view: 'list' | 'grid') => void;
  /** A search with no match is `populated` with no `items`. */
  state: 'populated' | 'loading' | 'error';
  /** Already searched and sorted. */
  items: readonly Item[];
  columns: TableColumn<Item>[];
  density: 'compact' | 'comfortable';
  /** The column the picked sort orders by, marked in the table's head. */
  sortedBy?: TableSort;
  /** The lines of one card, under its name. */
  card: (item: Item) => ReactNode;
  /** How many cards to a row, and how many stand in while loading. */
  gridColumns: 3 | 4;
  /** The height of a card standing in while loading, so the grid doesn't jump. */
  cardClassName?: string;
  loadingCardClassName: string;
  /**
   * When the block has its head, with the title and the period. `list` leaves it out of the grid
   * view, where it belongs to no table. `none` is for a page whose own head already says both.
   */
  head: 'always' | 'list' | 'none';
  search: string;
  onSearchChange: (search: string) => void;
  /** The value of the picked option. */
  sort: string;
  onSortChange: (sort: string) => void;
  sortOptions: readonly { value: string; label: string }[];
  /** Under the list: "Showing 12 of 18". */
  count?: ReactNode;
  /** Shows Load more beside `count`. */
  onLoadMore?: () => void;
  loadingMore: boolean;
  onRetry: () => void;
  labels: EntityListLabels;
};

type CardLinkProps = ComponentPropsWithoutRef<'a'> & { entry: EntityListItem };

// `entry`, because an anchor has a `target` of its own.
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

/**
 * The things in a place, such as an organization's projects or a project's targets, as a table or
 * as cards, with their own search, sort and view toggle. The host searches, sorts and pages.
 */
export function EntityList<Item extends EntityListItem>({
  view,
  onViewChange,
  state,
  items,
  columns,
  density,
  sortedBy,
  card,
  gridColumns,
  cardClassName,
  loadingCardClassName,
  head,
  search,
  onSearchChange,
  sort,
  onSortChange,
  sortOptions,
  count,
  onLoadMore,
  loadingMore,
  onRetry,
  labels,
}: EntityListProps<Item>): ReactElement {
  const sortLabel = sortOptions.find(option => option.value === sort)?.label ?? '';
  const loadMore = onLoadMore
    ? { label: labels.loadMore, onClick: onLoadMore, disabled: loadingMore }
    : undefined;
  const noMatch = state === 'populated' && items.length === 0;
  const grid = view === 'grid';
  const cards = grid && !noMatch && state !== 'error';

  return (
    <div className={styles.root}>
      <ControlsRow
        search={
          <SearchField
            variant="raised"
            placeholder={labels.searchPlaceholder}
            label={labels.search}
            clearLabel={labels.clearSearch}
            value={search}
            onValueChange={onSearchChange}
          />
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
          <Grid columns={gridColumns} gap={8}>
            {state === 'loading'
              ? Array.from({ length: gridColumns }, (_, index) => (
                  <Card key={index}>
                    <div className={loadingCardClassName}>
                      <BlockSkeleton kind="list" />
                    </div>
                  </Card>
                ))
              : items.map(item => (
                  <Card key={item.id} render={<CardLink entry={item} />}>
                    <span className={`${styles.cardContent} ${cardClassName ?? ''}`}>
                      <span className={styles.cardName}>{item.name}</span>
                      {card(item)}
                    </span>
                  </Card>
                ))}
          </Grid>
          {state === 'populated' && (count || loadMore) ? (
            <div className={styles.footer}>
              <span className={styles.footerText}>{count}</span>
              {loadMore ? (
                <Button
                  size="sm"
                  disabled={loadMore.disabled}
                  focusableWhenDisabled
                  onClick={loadMore.onClick}
                >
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
          showHead={head === 'always' || (head === 'list' && !grid)}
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
            density={density}
            columns={columns}
            rows={items}
            rowKey={item => item.id}
            rowHref={item => item.href}
            rowRender={item => item.render}
            sort={sortedBy}
            empty={{ message: labels.noMatch(search) }}
            footer={count || loadMore ? { text: count, action: loadMore } : undefined}
          />
        </DataBlock>
      )}
    </div>
  );
}
