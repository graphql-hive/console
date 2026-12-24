import type { ReactElement, ReactNode } from 'react';
import type { useRender } from '@base-ui/react/use-render';
import { Sparkline } from '../../data/sparkline/sparkline';
import type { TableColumn } from '../../data/table/table';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import {
  EntityList,
  type EntityListLabels,
  type EntityListProps,
} from '../entity-list/entity-list';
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

/** EntityList's labels, and the wording of a project's columns, card and empty state. */
export type OrganizationProjectsLabels = EntityListLabels & {
  columns: { project: string; type: string; targets: string; requests: string; versions: string };
  /** What a project's trend line shows, for assistive technology. */
  trend: string;
  /** The three lines of a card: "Federation · 3 targets", "41 schema versions in 7 days", "3.4M requests in 7 days". */
  cardType: (project: OrganizationProject) => string;
  cardVersions: (project: OrganizationProject) => string;
  cardRequests: (project: OrganizationProject) => string;
  /** A new organization, pointing at New project. */
  empty: { title: string; body: ReactNode; action: string };
};

export type OrganizationProjectsProps = Pick<
  EntityListProps<OrganizationProject>,
  | 'view'
  | 'onViewChange'
  | 'search'
  | 'onSearchChange'
  | 'sort'
  | 'onSortChange'
  | 'sortOptions'
  | 'count'
  | 'onLoadMore'
  | 'onRetry'
> & {
  /** `empty` is an organization with no projects. A search with no match is `populated` with no `projects`. */
  state?: 'populated' | 'empty' | 'loading' | 'error';
  /** The projects this member can open, already searched and sorted. */
  projects: readonly OrganizationProject[];
  /** The next projects are on their way. */
  loadingMore?: boolean;
  /** Starts a new project, from the empty state. Leave it out for a member who may not create one. */
  onCreate?: () => void;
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
      cardKind="project"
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
