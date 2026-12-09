import type { ReactElement, ReactNode } from 'react';
import { Input, Textarea } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { AccessList, type AccessListProps } from '../access-list/access-list';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { ReviewRows, type ReviewRowEntry } from '../review-rows/review-rows';
import { AccessField, type AccessFieldProps } from '../role-access/role-access-fields';
import { PermissionsField, type PermissionsFieldProps } from '../role-form/permissions-field';
import { Select, type SelectOption } from '../select/select';
import { StepForm, type StepFormLabels } from '../step-form/step-form';
import { tokenFormStyles as styles } from './token-form.css';

export type TokenFormStep = 'details' | 'access' | 'permissions' | 'review';

type TokenFormSelect = {
  label: string;
  value?: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder?: string;
  help?: ReactNode;
};

type TokenFormText = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
};

export type TokenFormEditProps = {
  /** `edit` makes a token in four steps. A token can't be changed afterwards. */
  mode: 'edit';
  /** The step shown. The app moves it on `onNext` and `onBack`, after checking what was entered. */
  step: TokenFormStep;
  /** The organization a personal token works in. Leave it out for the other kinds. */
  organization?: TokenFormSelect;
  name: TokenFormText & { help?: ReactNode; error?: ReactNode };
  /** What the token is for, in a sentence. */
  about: TokenFormText;
  /** When the token stops working. */
  expires: TokenFormSelect;
  /** Where the token reaches. A project's token starts at the project. */
  access: AccessFieldProps;
  permissions: PermissionsFieldProps & {
    onPermissionChange: (id: string, allowed: boolean) => void;
  };
  /** What the token will be, read back on the last step. */
  review: readonly ReviewRowEntry[];
  /** What went wrong when creating it. */
  error?: ReactNode;
  /** The token is being created: the last step's button waits. */
  busy?: boolean;
  labels: StepFormLabels & { steps: Record<TokenFormStep, string> };
  onCancel: () => void;
  onBack: () => void;
  /** Next was pressed, or Enter in a field, on the first three steps. */
  onNext: () => void;
  onSubmit: () => void;
};

export type TokenFormViewProps = {
  /** `view` shows a token as it was made. The only thing to do is revoke it. */
  mode: 'view';
  name: { label: string; value: string };
  about: { label: string; value: string };
  expires: { label: string; value: string };
  /** Where it reaches, in words, with the lines of access when it was narrowed. */
  access: { label: string; value: ReactNode; list?: Pick<AccessListProps, 'items' | 'labels'> };
  permissions: Omit<PermissionsFieldProps, 'onPermissionChange'>;
  labels: { close: string; revoke: string };
  onClose: () => void;
  /** Leave it out for someone who may not revoke the token. */
  onRevoke?: () => void;
};

export type TokenFormProps = TokenFormEditProps | TokenFormViewProps;

const order: readonly TokenFormStep[] = ['details', 'access', 'permissions', 'review'];

function TokenFormSelectField({ field }: { field: TokenFormSelect }): ReactElement {
  return (
    <Field label={field.label} help={field.help}>
      <Select
        aria-label={field.label}
        value={field.value}
        onValueChange={field.onValueChange}
        options={field.options}
        placeholder={field.placeholder}
      />
    </Field>
  );
}

function TokenFormEdit({
  step,
  organization,
  name,
  about,
  expires,
  access,
  permissions,
  review,
  labels,
  ...form
}: TokenFormEditProps): ReactElement {
  return (
    <StepForm
      {...form}
      steps={order.map(entry => labels.steps[entry])}
      current={order.indexOf(step)}
      labels={labels}
    >
      {step === 'details' ? (
        <>
          {organization ? <TokenFormSelectField field={organization} /> : null}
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
          <TokenFormSelectField field={expires} />
        </>
      ) : step === 'access' ? (
        <AccessField {...access} />
      ) : step === 'permissions' ? (
        <PermissionsField {...permissions} />
      ) : (
        <ReviewRows items={review} />
      )}
    </StepForm>
  );
}

function TokenFormView({
  name,
  about,
  expires,
  access,
  permissions,
  labels,
  onClose,
  onRevoke,
}: TokenFormViewProps): ReactElement {
  return (
    <Form
      fill
      onSubmit={onClose}
      actions={[
        { label: labels.close, variant: 'secondary', onClick: onClose },
        ...(onRevoke
          ? [{ label: labels.revoke, variant: 'danger' as const, onClick: onRevoke }]
          : []),
      ]}
    >
      <Scroller className={styles.scroll} focusable={false}>
        <div className={styles.fields}>
          <Field label={name.label}>
            <Input readOnly value={name.value} />
          </Field>
          <Field label={about.label}>
            <Textarea readOnly value={about.value} />
          </Field>
          <Field label={expires.label}>
            <Input readOnly value={expires.value} />
          </Field>
          <Field label={access.label}>
            <div className={styles.fields}>
              <span className={styles.access}>{access.value}</span>
              {access.list ? <AccessList {...access.list} /> : null}
            </div>
          </Field>
          <PermissionsField {...permissions} />
        </div>
      </Scroller>
    </Form>
  );
}

/**
 * An access token. `edit` is New token in four steps: what it is, where it reaches, what it may
 * do, then all of it read back. `view` is the same token afterwards, read only. Both fill the
 * sheet they sit in. Organization, project and personal tokens differ only in what is passed.
 */
export function TokenForm(props: TokenFormProps): ReactElement {
  return props.mode === 'edit' ? <TokenFormEdit {...props} /> : <TokenFormView {...props} />;
}
