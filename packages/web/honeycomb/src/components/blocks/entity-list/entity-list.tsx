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
  Grid,
  SearchField,
  SegmentedControl,
  Stack,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableSort } from '../../data/table/table';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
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
  /**
   * Which card this is. It sets the height of a card standing in while loading, so the grid
   * doesn't jump, and a `target` card is at least that tall once loaded.
   */
  cardKind: CardKind;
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

type CardKind = 'project' | 'target';

function EntityCardSkeleton({ kind }: { kind: CardKind }): ReactElement {
  return (
    <Card>
      <div className={styles.cardLoading[kind]}>
        <BlockSkeleton kind="list" />
      </div>
    </Card>
  );
}

type EntityCardProps = { item: EntityListItem; kind: CardKind; children: ReactNode };

function EntityCard({ item, kind, children }: EntityCardProps): ReactElement {
  return (
    <Card render={<CardLink entry={item} />}>
      <span className={styles.cardContent[kind]}>
        <span className={styles.cardName}>{item.name}</span>
        {children}
      </span>
    </Card>
  );
}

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
  cardKind,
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
    <Stack gap={4}>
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
                  <EntityCardSkeleton key={index} kind={cardKind} />
                ))
              : items.map(item => (
                  <EntityCard key={item.id} item={item} kind={cardKind}>
                    {card(item)}
                  </EntityCard>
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
    </Stack>
  );
}
