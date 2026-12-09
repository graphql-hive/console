import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { membership, schemaReviewerPermissions } from '../../../fixtures/membership';
import { schemaReviewerAllowed } from '../../../fixtures/role-permissions';
import { useRoleForm } from '../../../fixtures/use-role-form';
import { RoleForm, type RoleFormStep } from './role-form';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Forms/RoleForm';

const text = membership.roles.view;

function Held(): ReactElement {
  const [open, setOpen] = useState<readonly string[]>(
    schemaReviewerPermissions.map(group => group.id),
  );
  return (
    <RoleForm
      mode="view"
      title="Schema reviewer"
      description={text.description(
        'Approves failed schema checks on the projects it is given.',
        4,
      )}
      permissions={{
        label: text.permissions,
        groups: schemaReviewerPermissions,
        open,
        onOpenChange: setOpen,
        help: text.help,
      }}
      labels={{ close: text.close }}
      onClose={() => {}}
    />
  );
}

/** Figma's RoleForm, `mode = view`: what a role allows, a group per kind of thing. */
export const View = createPreview(() => (
  <div className={foundationsStyles.page}>
    <div style={{ width: '32.5rem' }}>
      <Held />
    </div>
  </div>
));

const steps = ['details', 'permissions', 'review'] as const;

type StepValues = { step: RoleFormStep; role: 'new' | 'Schema reviewer'; saveFails: boolean };

function HeldSteps({ step, role, saveFails }: StepValues): ReactElement {
  const wording = role === 'new' ? membership.roles.form.new : membership.roles.form.edit;
  const form = useRoleForm(
    role === 'new'
      ? { step }
      : {
          step,
          name: role,
          about: 'Approves failed schema checks on the projects it is given.',
          allowed: schemaReviewerAllowed,
        },
    { submit: wording.submit, fails: saveFails, onCancel: () => {}, onSaved: () => {} },
  );
  return <RoleForm {...form} />;
}

/**
 * `mode = edit`: New role and Edit role in three steps, at the size of Figma's sheet. `step` places
 * the form; Next and Back move it from there. With `saveFails`, the last step's button shows the
 * form's error.
 */
export const ThreeSteps = createPreview({
  controls: defineControls({
    step: { type: 'radio', options: steps, default: 'details' },
    role: { type: 'radio', options: ['new', 'Schema reviewer'], default: 'new' },
    saveFails: { type: 'boolean', default: false },
  }),
  render: values => (
    <div className={foundationsStyles.page}>
      <div
        style={{ display: 'flex', flexDirection: 'column', width: '30.75rem', height: '44.25rem' }}
      >
        <HeldSteps key={`${values.step} ${values.role}`} {...values} />
      </div>
    </div>
  ),
});
