import { createPreview, defineControls, type NavPath } from 'react-foundry';
import {
  CreateProjectState,
  createProjectStates,
} from '../../../screens/organization/projects/projects-state';
import { createProjectPreviewStyles } from './create-project-form.preview.css';

export const nav: NavPath = 'Forms/CreateProjectForm';

/** Figma's CreateProjectForm, at the width it has under New project. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: createProjectStates, default: 'empty' },
  }),
  render: values => (
    <div className={createProjectPreviewStyles.form}>
      <CreateProjectState state={values.state} onCancel={() => {}} onSubmit={() => {}} />
    </div>
  ),
});
