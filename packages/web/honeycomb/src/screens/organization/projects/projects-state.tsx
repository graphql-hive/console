import { useState, type ReactElement } from 'react';
import {
  OrganizationProjects,
  type OrganizationProject,
} from '../../../components/blocks/organization-projects/organization-projects';
import {
  CreateProjectForm,
  type CreateProjectValues,
} from '../../../components/forms/create-project-form/create-project-form';
import {
  createProjectErrors,
  createProjectLabels,
  organizationProjectsLabels,
  organizationProjectsSort,
  projectsPage,
  projectTypes,
} from '../../../fixtures/organization-projects';

// Figma's states on fixture data, for the previews and the screen. Not components to ship.

export const projectsStates = [
  'default',
  'none yet',
  'nothing matches',
  'loading',
  'couldn’t load',
  'view only',
] as const;

export type ProjectsStateName = (typeof projectsStates)[number];

const count = (text: string) => {
  const unit = { K: 1e3, M: 1e6 }[text.slice(-1)];
  return unit ? Number(text.slice(0, -1)) * unit : Number(text);
};

const sorts: Record<string, (a: OrganizationProject, b: OrganizationProject) => number> = {
  requests: (a, b) => count(b.requests) - count(a.requests),
  versions: (a, b) => b.schemaVersions - a.schemaVersions,
  name: (a, b) => a.name.localeCompare(b.name),
};

const page = 12;

export function ProjectsState({
  state,
  view,
  onViewChange,
  projects,
  onCreate,
  onRetry,
}: {
  state: ProjectsStateName;
  view: 'list' | 'grid';
  onViewChange: (view: 'list' | 'grid') => void;
  projects: readonly OrganizationProject[];
  onCreate?: () => void;
  onRetry?: () => void;
}): ReactElement {
  const startSearch = state === 'nothing matches' ? 'paymnts' : '';
  const [held, setHeld] = useState({ state, search: startSearch });
  const search = held.state === state ? held.search : startSearch;
  if (held.state !== state) {
    setHeld({ state, search: startSearch });
  }
  const [sort, setSort] = useState('requests');
  const [shown, setShown] = useState(page);
  const matches = projects
    .filter(project => project.name.includes(search.trim().toLowerCase()))
    .sort(sorts[sort]);
  const visible = matches.slice(0, shown);

  return (
    <OrganizationProjects
      view={view}
      onViewChange={onViewChange}
      state={
        state === 'none yet'
          ? 'empty'
          : state === 'loading'
            ? 'loading'
            : state === 'couldn’t load'
              ? 'error'
              : 'populated'
      }
      projects={visible}
      search={search}
      onSearchChange={value => setHeld({ state, search: value })}
      sort={sort}
      onSortChange={setSort}
      sortOptions={organizationProjectsSort}
      count={
        matches.length === 0
          ? undefined
          : matches.length > visible.length
            ? projectsPage.showing(visible.length, matches.length)
            : projectsPage.total(matches.length)
      }
      onLoadMore={matches.length > visible.length ? () => setShown(shown + page) : undefined}
      onCreate={onCreate}
      onRetry={() => onRetry?.()}
      labels={organizationProjectsLabels}
    />
  );
}

export const createProjectStates = [
  'empty',
  'filled',
  'slug-error',
  'target-error',
  'failed',
  'submitting',
] as const;

export type CreateProjectStateName = (typeof createProjectStates)[number];

const start = (state: CreateProjectStateName): CreateProjectValues => ({
  slug: state === 'empty' ? '' : 'storefront-api',
  type: 'monolith',
  target: state === 'target-error' ? 'Production EU' : 'production',
});

/** What came back for the form that was sent, shown over the state's own. */
export type SentProject = { busy?: boolean; errors?: { slug?: string }; error?: string };

export function CreateProjectState({
  state,
  sent,
  onEdit,
  onCancel,
  onSubmit,
}: {
  state: CreateProjectStateName;
  sent?: SentProject;
  onEdit?: () => void;
  onCancel: () => void;
  onSubmit: (values: CreateProjectValues) => void;
}): ReactElement {
  const [held, setHeld] = useState({ state, values: start(state) });
  const values = held.state === state ? held.values : start(state);
  if (held.state !== state) {
    setHeld({ state, values });
  }
  return (
    <CreateProjectForm
      values={values}
      onValuesChange={next => {
        setHeld({ state, values: next });
        onEdit?.();
      }}
      errors={{
        slug: sent?.errors?.slug ?? (state === 'slug-error' ? createProjectErrors.slug : undefined),
        target: state === 'target-error' ? createProjectErrors.target : undefined,
      }}
      error={sent?.error ?? (state === 'failed' ? createProjectErrors.failed : undefined)}
      busy={sent?.busy || state === 'submitting'}
      valid={/^[a-z0-9-]+$/.test(values.slug)}
      onSubmit={() => onSubmit(values)}
      onCancel={onCancel}
      types={projectTypes}
      labels={createProjectLabels}
    />
  );
}
