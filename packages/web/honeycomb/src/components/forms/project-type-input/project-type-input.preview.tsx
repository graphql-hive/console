import { useState, type ReactElement } from 'react';
import { createPreview, type NavPath } from 'react-foundry';
import { createProjectLabels, projectTypes } from '../../../fixtures/organization-projects';
import { ProjectTypeInput } from './project-type-input';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/ProjectTypeInput';

function Picker(): ReactElement {
  const [type, setType] = useState('monolith');
  return (
    <ProjectTypeInput
      label={createProjectLabels.type}
      value={type}
      onValueChange={setType}
      options={projectTypes}
    />
  );
}

/** Figma's ProjectTypeInput. Its `type` is the segment picked. */
export const Playground = createPreview({
  render: () => (
    <div className={createProjectPreviewStyles.form}>
      <Picker />
    </div>
  ),
});
