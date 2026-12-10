import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { projectOverview } from '../../../fixtures/project-overview';
import { CreateTargetForm } from './create-target-form';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/CreateTargetForm';

const states = ['empty', 'filled', 'slug error', 'failed', 'submitting'] as const;
const text = projectOverview.createTarget;

function Shown({ state }: { state: (typeof states)[number] }): ReactElement {
  const [slug, setSlug] = useState(state === 'empty' ? '' : 'staging');
  return (
    <div className={createProjectPreviewStyles.form}>
      <CreateTargetForm
        value={slug}
        onValueChange={setSlug}
        slugError={state === 'slug error' ? text.taken : undefined}
        error={state === 'failed' ? text.failed : undefined}
        busy={state === 'submitting'}
        valid={slug.trim() !== ''}
        onSubmit={() => {}}
        onCancel={() => {}}
        labels={text.labels}
      />
    </div>
  );
}

/** Figma's CreateTargetForm, at the width it has under New target. */
export const Playground = createPreview({
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'empty' },
  }),
  render: values => <Shown key={values.state} {...values} />,
});
