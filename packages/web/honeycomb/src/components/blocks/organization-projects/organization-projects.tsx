import type { ReactElement, ReactNode } from 'react';
import type { useRender } from '@base-ui/react/use-render';
import { Sparkline } from '../../data/sparkline/sparkline';
import type { TableColumn } from '../../data/table/table';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import type { DataBlockLabels } from '../block/data-block';
import { EntityList } from '../entity-list/entity-list';
import { entityListStyles } from '../entity-list/entity-list.css';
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

/**
 * Figma's Projects list: every project of an organization that the member can open, as a table or
 * as cards, with its own search, sort and view toggle. The host searches, sorts and pages.
 */
export function OrganizationProjects({
  state = 'populated',
  projects,
  loadingMore = false,
  onCreate,
  labels,
  ...rest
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

  return (
    <EntityList
      {...rest}
      state={state}
      items={projects}
      columns={tableColumns(labels)}
      density="comfortable"
      gridColumns={4}
      loadingCardClassName={styles.cardLoading}
      head="none"
      loadingMore={loadingMore}
      labels={labels}
      card={project => (
        <>
          <span className={entityListStyles.cardLine}>{labels.cardType(project)}</span>
          <span className={entityListStyles.cardLine}>{labels.cardVersions(project)}</span>
          <span className={entityListStyles.cardLine}>{labels.cardRequests(project)}</span>
          <Sparkline data={project.trend} fill="area" width="fill" />
        </>
      )}
    />
  );
}
