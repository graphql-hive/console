import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useRender } from '@base-ui/react/use-render';
import { Button, Card, SearchField, SegmentedControl } from '@graphql-hive/honeycomb-primitives';
import { Sparkline } from '../../data/sparkline/sparkline';
import { Table, type TableColumn } from '../../data/table/table';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { Grid } from '../../layouts/grid/grid';
import { DropdownButton } from '../../navigation/dropdown-button/dropdown-button';
import { BlockMessage } from '../block-message/block-message';
import { BlockSkeleton } from '../block/block-skeleton';
import { DataBlock, type DataBlockLabels } from '../block/data-block';
import { organizationProjectsStyles as styles } from './organization-projects.css';

export type OrganizationProject = {
  id: string;
  name: string;
  href: string;
  /** The router's link for the project, such as TanStack's `<Link to="…" />`. */
  render?: useRender.RenderProp;
  /** "Federation", "Monolith", "Schema stitching". */
  type: string;
  targets: number;
  /** Requests in the period, already formatted: "3.4M". */
  requests: string;
  /** Requests over the period, oldest first. */
  trend: readonly number[];
  /** Schema versions published in the period. */
  schemaVersions: number;
};

export type OrganizationProjectsLabels = {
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
  columns: { project: string; type: string; targets: string; requests: string; versions: string };
  /** What a project's trend line shows, for assistive technology. */
  trend: string;
  /** The three lines of a card: "Federation · 3 targets", "41 schema versions in 7 days", "3.4M requests in 7 days". */
  cardType: (project: OrganizationProject) => string;
  cardVersions: (project: OrganizationProject) => string;
  cardRequests: (project: OrganizationProject) => string;
  /** When the search finds nothing: "No project matches “paymnts”." */
  noMatch: (search: string) => string;
  /** A new organization, pointing at New project. */
  empty: { title: string; body: ReactNode; action: string };
  loadMore: string;
  block: DataBlockLabels;
};

export type OrganizationProjectsProps = {
  view: 'list' | 'grid';
  onViewChange: (view: 'list' | 'grid') => void;
  /** `empty` is an organization with no projects. A search with no match is `populated` with no `projects`. */
  state?: 'populated' | 'empty' | 'loading' | 'error';
  /** The projects this member can open, already searched and sorted. */
  projects: readonly OrganizationProject[];
  search: string;
  onSearchChange: (search: string) => void;
  /** The value of the picked option. */
  sort: string;
  onSortChange: (sort: string) => void;
  sortOptions: readonly { value: string; label: string }[];
  /** Under the projects: "Showing 12 of 18", or "6 projects". */
  count?: ReactNode;
  /** Shows Load more beside `count`. */
  onLoadMore?: () => void;
  /** The next projects are on their way. */
  loadingMore?: boolean;
  /** Starts a new project, from the empty state. Leave it out for a member who may not create one. */
  onCreate?: () => void;
  onRetry: () => void;
  labels: OrganizationProjectsLabels;
};

const tableColumns = (labels: OrganizationProjectsLabels): TableColumn<OrganizationProject>[] => [
  { key: 'project', header: labels.columns.project, value: project => project.name },
  {
    key: 'type',
    header: labels.columns.type,
    width: 170,
    tone: 'secondary',
    value: project => project.type,
  },
  {
    key: 'targets',
    header: labels.columns.targets,
    width: 70,
    align: 'end',
    font: 'code',
    tone: 'secondary',
    value: project => project.targets,
  },
  {
    key: 'requests',
    header: labels.columns.requests,
    width: 220,
    align: 'end',
    kind: 'custom',
    render: project => (
      <span className={styles.requests}>
        <Sparkline data={project.trend} width={120} label={labels.trend} />
        <span className={styles.requestsCount}>{project.requests}</span>
      </span>
    ),
  },
  {
    key: 'versions',
    header: labels.columns.versions,
    width: 150,
    align: 'end',
    font: 'code',
    tone: 'secondary',
    value: project => project.schemaVersions,
  },
];

type CardLinkProps = ComponentPropsWithoutRef<'a'> & { project: OrganizationProject };

const CardLink = forwardRef<HTMLElement, CardLinkProps>(function CardLink(
  { project, className, ...props },
  ref,
) {
  return useRender({
    defaultTagName: 'a',
    render: project.render,
    ref,
    props: { ...props, href: project.href, className: `${className ?? ''} ${styles.card}` },
  });
});

function ProjectCard({
  project,
  labels,
}: {
  project: OrganizationProject;
  labels: OrganizationProjectsLabels;
}): ReactElement {
  return (
    <Card render={<CardLink project={project} />}>
      <span className={styles.cardContent}>
        <span className={styles.cardName}>{project.name}</span>
        <span className={styles.cardLine}>{labels.cardType(project)}</span>
        <span className={styles.cardLine}>{labels.cardVersions(project)}</span>
        <span className={styles.cardLine}>{labels.cardRequests(project)}</span>
        <Sparkline data={project.trend} fill="area" width="fill" />
      </span>
    </Card>
  );
}

const loadingCards = [0, 1, 2, 3] as const;

/**
 * Figma's Projects list: every project of an organization that the member can open, as a table or
 * as cards, with its own search, sort and view toggle. The host searches, sorts and pages.
 */
export function OrganizationProjects({
  view,
  onViewChange,
  state = 'populated',
  projects,
  search,
  onSearchChange,
  sort,
  onSortChange,
  sortOptions,
  count,
  onLoadMore,
  loadingMore = false,
  onCreate,
  onRetry,
  labels,
}: OrganizationProjectsProps): ReactElement {
  if (state === 'empty') {
    return (
      <EmptyState
        title={labels.empty.title}
        action={onCreate ? { label: labels.empty.action, onClick: onCreate } : undefined}
      >
        {labels.empty.body}
      </EmptyState>
    );
  }

  const sortLabel = sortOptions.find(option => option.value === sort)?.label ?? '';
  const loadMore = onLoadMore
    ? { label: labels.loadMore, onClick: onLoadMore, disabled: loadingMore }
    : undefined;
  const noMatch = state === 'populated' && projects.length === 0;
  const cards = view === 'grid' && !noMatch && state !== 'error';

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
          <Grid columns={4} gap={8}>
            {state === 'loading'
              ? loadingCards.map(card => (
                  <Card key={card}>
                    <div className={styles.cardLoading}>
                      <BlockSkeleton kind="list" />
                    </div>
                  </Card>
                ))
              : projects.map(project => (
                  <ProjectCard key={project.id} project={project} labels={labels} />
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
          meta={state === 'populated' ? labels.period : undefined}
          state={state}
          onRetry={onRetry}
          labels={labels.block}
          message={
            noMatch && view === 'grid' ? (
              <div className={styles.noMatch}>
                <BlockMessage>{labels.noMatch(search)}</BlockMessage>
              </div>
            ) : undefined
          }
        >
          <Table
            label={labels.title}
            density="comfortable"
            columns={tableColumns(labels)}
            rows={projects}
            rowKey={project => project.id}
            rowHref={project => project.href}
            rowRender={project => project.render}
            empty={{ message: labels.noMatch(search) }}
            footer={count || loadMore ? { text: count, action: loadMore } : undefined}
          />
        </DataBlock>
      )}
    </div>
  );
}
