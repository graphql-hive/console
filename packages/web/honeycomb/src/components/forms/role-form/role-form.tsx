import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { Accordion, Input, SettingRow, Textarea } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { ReviewRows, type ReviewRowEntry } from '../review-rows/review-rows';
import { Steps } from '../steps/steps';
import { roleFormStyles as styles } from './role-form.css';

export type RolePermission = {
  id: string;
  /** "View members". */
  title: string;
  /** What it lets a member do. */
  description?: ReactNode;
  allowed: boolean;
  /** It can't be changed here: one the viewer's own role can't give, or one that needs another first. */
  disabled?: boolean;
  /** Why it is off, under the description: "Needs View members". */
  reason?: ReactNode;
};

export type RolePermissionGroup = {
  id: string;
  /** What the permissions are about: "Members", "Schema Checks". */
  title: string;
  /** Quiet text at the end of the head: "1 allowed", "1 of 2 allowed". */
  meta?: ReactNode;
  permissions: readonly RolePermission[];
};

type RolePermissionsField = {
  label: string;
  groups: readonly RolePermissionGroup[];
  /** The `id` of every open group. */
  open: readonly string[];
  onOpenChange: (open: string[]) => void;
  help?: ReactNode;
};

export type RoleFormViewProps = {
  /** `view` lists what a role allows and changes nothing. */
  mode: 'view';
  /** Leave both out where the dialog around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  permissions: RolePermissionsField;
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
  permissions: RolePermissionsField & {
    onPermissionChange: (id: string, allowed: boolean) => void;
  };
  /** What the role will be, read back on the last step. */
  review: readonly ReviewRowEntry[];
  /** What went wrong when saving. */
  error?: ReactNode;
  /** The role is being saved: the last step's button waits. */
  busy?: boolean;
  labels: {
    /** Names the steps for assistive technology: "Progress". */
    progress: string;
    steps: Record<RoleFormStep, string>;
    cancel: string;
    back: string;
    next: string;
    /** The last step's button: "Create role", "Save". */
    submit: string;
  };
  onCancel: () => void;
  onBack: () => void;
  /** Next was pressed, or Enter in a field, on the first two steps. */
  onNext: () => void;
  onSubmit: () => void;
};

export type RoleFormProps = RoleFormViewProps | RoleFormEditProps;

const order: readonly RoleFormStep[] = ['details', 'permissions', 'review'];
const noop = () => {};

type RoleFormPermissionProps = RolePermission & {
  onChange?: (id: string, allowed: boolean) => void;
};

function RoleFormPermission({
  id,
  title,
  description,
  allowed,
  disabled,
  reason,
  onChange,
}: RoleFormPermissionProps): ReactElement {
  return (
    <SettingRow
      title={title}
      description={
        reason ? (
          <>
            {description}
            <span className={styles.reason}>{reason}</span>
          </>
        ) : (
          description
        )
      }
      checked={allowed}
      onCheckedChange={onChange ? next => onChange(id, next) : noop}
      disabled={disabled || !onChange}
    />
  );
}

type RoleFormPermissionsProps = RolePermissionsField & {
  onPermissionChange?: (id: string, allowed: boolean) => void;
};

function RoleFormPermissions({
  label,
  groups,
  open,
  onOpenChange,
  help,
  onPermissionChange,
}: RoleFormPermissionsProps): ReactElement {
  return (
    <Field label={label} help={help}>
      <Accordion
        value={open}
        onValueChange={onOpenChange}
        items={groups.map(group => ({
          value: group.id,
          title: group.title,
          meta: group.meta,
          content: group.permissions.map(permission => (
            <RoleFormPermission key={permission.id} {...permission} onChange={onPermissionChange} />
          )),
        }))}
      />
    </Field>
  );
}

function RoleFormEdit({
  step,
  name,
  about,
  permissions,
  review,
  error,
  busy = false,
  labels,
  onCancel,
  onBack,
  onNext,
  onSubmit,
}: RoleFormEditProps): ReactElement {
  const content = useRef<HTMLDivElement>(null);
  const shown = useRef(step);
  const first = step === 'details';
  const last = step === 'review';

  // A new step starts at its first control, or on the answers when there is nothing to fill in.
  useEffect(() => {
    if (shown.current === step) {
      return;
    }
    shown.current = step;
    const control = content.current?.querySelector<HTMLElement>(
      'input, textarea, [role="switch"]:not([disabled])',
    );
    (control ?? content.current)?.focus();
  }, [step]);

  return (
    <Form
      fill
      error={error}
      onSubmit={last ? onSubmit : onNext}
      actions={[
        first
          ? { label: labels.cancel, variant: 'secondary', onClick: onCancel }
          : { label: labels.back, variant: 'secondary', onClick: onBack, disabled: busy },
        { label: last ? labels.submit : labels.next, submit: true, disabled: busy },
      ]}
    >
      <Steps
        label={labels.progress}
        steps={order.map(entry => ({ label: labels.steps[entry] }))}
        current={order.indexOf(step)}
      />
      <Scroller className={styles.scroll} focusable={false}>
        <div ref={content} tabIndex={-1} className={styles.step}>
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
            <RoleFormPermissions {...permissions} />
          ) : (
            <ReviewRows items={review} />
          )}
        </div>
      </Scroller>
    </Form>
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
      <RoleFormPermissions {...permissions} />
    </Form>
  );
}
