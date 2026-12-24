import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { proposal, stageSteps } from '../../../fixtures/proposals';
import { StageChangeForm } from './stage-change-form';
import { createProjectPreviewStyles } from '../create-project-form/create-project-form.preview.css';

export const nav: NavPath = 'Forms/StageChangeForm';

const steps = ['approve', 'cancel'] as const;
const states = ['empty', 'filled', 'busy', 'failed'] as const;

function Shown({
  step: name,
  state,
}: {
  step: (typeof steps)[number];
  state: (typeof states)[number];
}): ReactElement {
  const step =
    name === 'approve'
      ? stageSteps.review.forward!
      : stageSteps.review.others.find(other => other.id === 'cancel')!;
  const [comment, setComment] = useState(
    state === 'empty' ? '' : 'Looks good. The mobile team can pick this up next sprint.',
  );
  return (
    <div className={createProjectPreviewStyles.form}>
      <StageChangeForm
        comment={comment}
        onCommentChange={setComment}
        tone={step.danger ? 'danger' : 'default'}
        busy={state === 'busy'}
        error={state === 'failed' ? 'The stage couldn’t be changed. Try again.' : undefined}
        onCancel={() => {}}
        onSubmit={() => {}}
        labels={{
          title: step.title,
          description: step.description,
          comment: proposal.comment,
          cancel: step.cancel ?? proposal.cancel,
          submit: step.label,
        }}
      />
    </div>
  );
}

/** Figma's stage change popover, at the width it has under the toolbar. */
export const Playground = createPreview({
  controls: defineControls({
    step: { type: 'radio', options: steps, default: 'approve' },
    state: { type: 'radio', options: states, default: 'empty' },
  }),
  render: values => <Shown key={`${values.step}-${values.state}`} {...values} />,
});
