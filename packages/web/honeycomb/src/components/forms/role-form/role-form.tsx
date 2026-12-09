import type { ReactElement, ReactNode } from 'react';
import { Input, Textarea } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { ReviewRows, type ReviewRowEntry } from '../review-rows/review-rows';
import { StepForm, type StepFormLabels } from '../step-form/step-form';
import { PermissionsField, type PermissionsFieldProps } from './permissions-field';

export type { RolePermission, RolePermissionGroup } from './permissions-field';

export type RoleFormViewProps = {
  /** `view` lists what a role allows and changes nothing. */
  mode: 'view';
  /** Leave both out where the dialog around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  permissions: Omit<PermissionsFieldProps, 'onPermissionChange'>;
  labels: { close: string };
  onClose: () => void;
};

export type RoleFormStep = 'details' | 'permissions' | 'review';

export type RoleFormEditProps = {
  /** `edit` makes a role or changes one in three steps. The wording says which. */
  mode: 'edit';
  /** The step shown. The app moves it on `onNext` and `onBack`, after checking what was entered. */
  step: RoleFormStep;
  name: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
    help?: ReactNode;
    error?: ReactNode;
  };
  /** What the role is for, in a sentence. */
  about: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
  };
  permissions: PermissionsFieldProps & {
    onPermissionChange: (id: string, allowed: boolean) => void;
  };
  /** What the role will be, read back on the last step. */
  review: readonly ReviewRowEntry[];
  /** What went wrong when saving. */
  error?: ReactNode;
  /** The role is being saved: the last step's button waits. */
  busy?: boolean;
  labels: StepFormLabels & { steps: Record<RoleFormStep, string> };
  onCancel: () => void;
  onBack: () => void;
  /** Next was pressed, or Enter in a field, on the first two steps. */
  onNext: () => void;
  onSubmit: () => void;
};

export type RoleFormProps = RoleFormViewProps | RoleFormEditProps;

const order: readonly RoleFormStep[] = ['details', 'permissions', 'review'];

function RoleFormEdit({
  step,
  name,
  about,
  permissions,
  review,
  labels,
  ...form
}: RoleFormEditProps): ReactElement {
  return (
    <StepForm
      {...form}
      steps={order.map(entry => labels.steps[entry])}
      current={order.indexOf(step)}
      labels={labels}
    >
      {step === 'details' ? (
        <>
          <Field label={name.label} help={name.help} error={name.error}>
            <Input
              value={name.value}
              placeholder={name.placeholder}
              onChange={event => name.onValueChange(event.target.value)}
            />
          </Field>
          <Field label={about.label}>
            <Textarea
              value={about.value}
              placeholder={about.placeholder}
              onChange={event => about.onValueChange(event.target.value)}
            />
          </Field>
        </>
      ) : step === 'permissions' ? (
        <PermissionsField {...permissions} />
      ) : (
        <ReviewRows items={review} />
      )}
    </StepForm>
  );
}

/**
 * A role's permissions, a group per kind of thing they are about. `view` only lists them; `edit`
 * is the three steps of New role and Edit role: the name, the permissions, then what was entered
 * read back. It fills the sheet it sits in, so its buttons stay at the bottom from step to step.
 */
export function RoleForm(props: RoleFormProps): ReactElement {
  if (props.mode === 'edit') {
    return <RoleFormEdit {...props} />;
  }
  const { title, description, permissions, labels, onClose } = props;
  return (
    <Form
      title={title}
      description={description}
      onSubmit={onClose}
      actions={[{ label: labels.close, variant: 'secondary', onClick: onClose }]}
    >
      <PermissionsField {...permissions} />
    </Form>
  );
}
