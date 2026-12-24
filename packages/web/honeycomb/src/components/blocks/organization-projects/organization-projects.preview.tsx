import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  organizationProjects,
  organizationProjectsViewOnly,
} from '../../../fixtures/organization-projects';
import {
  ProjectsState,
  projectsStates,
  type ProjectsStateName,
} from '../../../screens/organization/projects/projects-state';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/OrganizationProjects';

function Projects({ state }: { state: ProjectsStateName }): ReactElement {
  const [view, setView] = useState<'list' | 'grid'>('list');
  return (
    <ProjectsState
      state={state}
      view={view}
      onViewChange={setView}
      projects={state === 'view only' ? organizationProjectsViewOnly : organizationProjects}
      onCreate={() => {}}
    />
  );
}

/** Figma's Projects list. The toggle beside Sort switches between its `view = list` and `view = grid`. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: projectsStates, default: 'default' },
  }),
  render: values => (
    <div className={blockPreviewStyles.page}>
      <Projects state={values.state} />
    </div>
  ),
});
