import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { OrganizationProject } from '../../../components/blocks/organization-projects/organization-projects';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import {
  createProjectLabels,
  organizationProjects,
  organizationProjectsViewOnly,
  projectsPage,
  projectTypes,
} from '../../../fixtures/organization-projects';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';
import {
  CreateProjectState,
  createProjectStates,
  ProjectsState,
  projectsStates,
  type CreateProjectStateName,
  type ProjectsStateName,
} from './projects-state';

export const nav: NavPath = 'Screens/Organization/Projects';

type Values = {
  state: ProjectsStateName;
  view: 'list' | 'grid';
  form: 'closed' | 'open';
  formState: CreateProjectStateName;
};

export function Projects({
  state,
  view: startView,
  form,
  formState,
  rowLink,
}: Values & { rowLink?: (id: string) => FixtureLink }): ReactElement {
  const [held, setHeld] = useState({ startView, form, view: startView, open: form === 'open' });
  if (held.startView !== startView || held.form !== form) {
    setHeld({ startView, form, view: startView, open: form === 'open' });
  }
  const setOpen = (open: boolean) => setHeld(now => ({ ...now, open }));
  const [created, setCreated] = useState<OrganizationProject[]>([]);
  const toasts = useToast();
  const viewOnly = state === 'view only';
  const projects = [
    ...created,
    ...(viewOnly ? organizationProjectsViewOnly : organizationProjects),
  ].map(project => ({ ...project, ...rowLink?.(project.id) }));
  const lede =
    state === 'none yet' || state === 'couldn’t load' || state === 'view only'
      ? projectsPage.lede[state]
      : projectsPage.lede.list;

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Projects' }}
      action={
        viewOnly
          ? {
              label: projectsPage.newProject,
              disabled: true,
              disabledReason: projectsPage.noPermission,
              onClick: () => {},
            }
          : {
              label: projectsPage.newProject,
              form: {
                label: String(createProjectLabels.title),
                open: held.open,
                onOpenChange: setOpen,
                content: (
                  <CreateProjectState
                    state={formState}
                    onCancel={() => setOpen(false)}
                    onSubmit={values => {
                      // The app lands on the new project's overview. Here it joins the list.
                      setCreated(now => [
                        {
                          id: values.slug,
                          name: values.slug,
                          href: `#/acme/${values.slug}`,
                          type: projectTypes.find(type => type.value === values.type)?.label ?? '',
                          targets: 1,
                          requests: '0',
                          schemaVersions: 0,
                          trend: [],
                        },
                        ...now,
                      ]);
                      setOpen(false);
                      toasts.add({ tone: 'success', title: `${values.slug} created` });
                    }}
                  />
                ),
              },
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
              loading={state === 'loading'}
            />
          }
        >
          <ProjectsState
            state={state}
            view={held.view}
            onViewChange={view => setHeld(now => ({ ...now, view }))}
            projects={projects}
            onCreate={() => setOpen(true)}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Projects, on Page / Wide, with Create project under New project. Sending the
 * form adds the project to the list; landing on its overview comes with the Project pages.
 */
export const ProjectsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: projectsStates, default: 'default' },
    view: { type: 'radio', options: ['list', 'grid'], default: 'list' },
    form: { type: 'radio', options: ['closed', 'open'], default: 'closed' },
    formState: { type: 'radio', options: createProjectStates, default: 'empty' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Projects {...values} />
    </ToastProvider>
  ),
});
