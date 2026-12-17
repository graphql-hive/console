import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import {
  nectar,
  sessionControls,
  useAsked,
  useSession,
  type SessionValues,
} from '../../../fixtures/nectar';
import {
  createProjectErrors,
  createProjectLabels,
  organizationProjectsViewOnly,
  projectsPage,
} from '../../../fixtures/organization-projects';
import { lastWeek } from '../../../fixtures/queries/format';
import {
  CreateProjectDocument,
  OrganizationProjectsDocument,
  projectTypeOf,
  toOrganizationProjects,
} from '../../../fixtures/queries/projects';
import { FixtureShell, useShellOrganization, type FixtureLink } from '../../fixture-shell';
import {
  CreateProjectState,
  createProjectStates,
  ProjectsState,
  projectsStates,
  type CreateProjectStateName,
  type ProjectsStateName,
  type SentProject,
} from './projects-state';

export const nav: NavPath = 'Screens/Organization/Projects';

const networks = ['instant', 'realistic', 'slow'] as const;

type Values = {
  state: ProjectsStateName;
  view: 'list' | 'grid';
  form: 'closed' | 'open';
  formState: CreateProjectStateName;
  network?: (typeof networks)[number];
} & SessionValues;

const startIn = (state: ProjectsStateName) => (state === 'none yet' ? 'acme-labs' : 'acme');

export function Projects({
  state,
  view: startView,
  form,
  formState,
  network = 'instant',
  rowLink,
  viewAs,
  reset,
}: Values & { rowLink?: (id: string) => FixtureLink }): ReactElement {
  useSession({ viewAs, reset });
  const [held, setHeld] = useState({ startView, form, view: startView, open: form === 'open' });
  if (held.startView !== startView || held.form !== form) {
    setHeld({ startView, form, view: startView, open: form === 'open' });
  }
  const setOpen = (open: boolean) => setHeld(now => ({ ...now, open }));
  const [place, setPlace] = useState({ state, organization: startIn(state) });
  if (place.state !== state) {
    setPlace({ state, organization: startIn(state) });
  }
  const organization = useShellOrganization() ?? place.organization;
  const [sent, setSent] = useState<SentProject>({});
  const toasts = useToast();
  const viewOnly = state === 'view only';
  const asked = useAsked(
    OrganizationProjectsDocument,
    { organizationSlug: organization, period: lastWeek(nectar.now) },
    state === 'loading' ? 'stalled' : state === 'couldn’t load' ? 'offline' : network,
  );
  const projects = (
    viewOnly ? organizationProjectsViewOnly : toOrganizationProjects(asked.data)
  ).map(project => ({ ...project, ...rowLink?.(project.id) }));
  const shown: ProjectsStateName = viewOnly
    ? state
    : asked.status === 'loading'
      ? 'loading'
      : asked.status === 'failed'
        ? 'couldn’t load'
        : projects.length === 0
          ? 'none yet'
          : state === 'nothing matches'
            ? state
            : 'default';
  const lede =
    shown === 'view only' || shown === 'couldn’t load'
      ? projectsPage.lede[shown]
      : shown === 'none yet'
        ? projectsPage.lede['none yet'](organization)
        : projectsPage.lede.list(projects.length, organization);
  const mayCreate = !viewOnly && asked.data?.organizationBySlug?.viewerCanCreateProject !== false;

  const create = (values: { slug: string; type: string }) => {
    setSent({ busy: true });
    nectar
      .request(
        CreateProjectDocument,
        {
          input: {
            organization: { bySelector: { organizationSlug: organization } },
            slug: values.slug,
            type: projectTypeOf[values.type as keyof typeof projectTypeOf],
          },
        },
        { network },
      )
      .then(
        ({ data }) => {
          const result = data?.createProject;
          if (result?.ok) {
            // The app lands on the new project's overview. Here it joins the list.
            setSent({});
            setOpen(false);
            toasts.add({ tone: 'success', title: `${values.slug} created` });
          } else if (result?.error?.inputErrors.slug) {
            setSent({ errors: { slug: result.error.inputErrors.slug } });
          } else {
            setSent({ error: result?.error?.message ?? createProjectErrors.failed });
          }
        },
        () => setSent({ error: createProjectErrors.failed }),
      );
  };

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Projects' }}
      organization={organization}
      onOrganizationChange={name => setPlace({ state, organization: name })}
      action={
        mayCreate
          ? {
              label: projectsPage.newProject,
              form: {
                label: String(createProjectLabels.title),
                open: held.open,
                onOpenChange: setOpen,
                content: (
                  <CreateProjectState
                    state={formState}
                    sent={sent}
                    onEdit={() => setSent({})}
                    onCancel={() => setOpen(false)}
                    onSubmit={create}
                  />
                ),
              },
            }
          : {
              label: projectsPage.newProject,
              disabled: true,
              disabledReason: projectsPage.noPermission,
              onClick: () => {},
            }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={projectsPage.overline}
              title={projectsPage.title}
              lede={lede}
              loading={shown === 'loading'}
            />
          }
        >
          <ProjectsState
            state={shown}
            view={held.view}
            onViewChange={view => setHeld(now => ({ ...now, view }))}
            projects={projects}
            onCreate={mayCreate ? () => setOpen(true) : undefined}
            onRetry={asked.retry}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Projects, on Page / Wide, with Create project under New project. The projects
 * are nectar's answer for the shell's organization, and sending the form creates one there;
 * landing on its overview comes with the Project pages. View only is still hand-written.
 */
export const ProjectsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: projectsStates, default: 'default' },
    view: { type: 'radio', options: ['list', 'grid'], default: 'list' },
    form: { type: 'radio', options: ['closed', 'open'], default: 'closed' },
    formState: { type: 'radio', options: createProjectStates, default: 'empty' },
    network: { type: 'radio', options: networks, default: 'instant' },
    ...sessionControls,
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Projects {...values} />
    </ToastProvider>
  ),
});
