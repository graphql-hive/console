import type { ReactElement, ReactNode } from 'react';
import { Input } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { Field } from '../field/field';
import { Form } from '../form/form';
import { providerFormStyles as styles } from './provider-form.css';

export type ProviderFormField = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  help?: ReactNode;
  error?: ReactNode;
};

export type ProviderFormProps = {
  /** The provider's discovery document. The app reads it and fills the three endpoints. */
  metadata: ProviderFormField;
  authorization: ProviderFormField;
  token: ProviderFormField;
  userinfo: ProviderFormField;
  clientId: ProviderFormField;
  /** Typed hidden. When editing, the app leaves it empty to keep the one it has. */
  clientSecret: ProviderFormField;
  /** What went wrong with the request. */
  error?: ReactNode;
  busy?: boolean;
  labels: { cancel: string; submit: string };
  onCancel: () => void;
  onSubmit: () => void;
};

type ItemProps = { field: ProviderFormField; type?: 'url' | 'password' | 'text' };

function ProviderFormItem({ field, type = 'url' }: ItemProps): ReactElement {
  return (
    <Field label={field.label} help={field.help} error={field.error}>
      <Input
        type={type}
        spellCheck={false}
        autoComplete="off"
        value={field.value}
        placeholder={field.placeholder}
        onChange={event => field.onValueChange(event.currentTarget.value)}
      />
    </Field>
  );
}

/**
 * Figma's Connect a provider form, and Edit provider with the values filled in: the details of
 * an OpenID Connect application. It fills the sheet it sits in.
 */
export function ProviderForm({
  metadata,
  authorization,
  token,
  userinfo,
  clientId,
  clientSecret,
  error,
  busy = false,
  labels,
  onCancel,
  onSubmit,
}: ProviderFormProps): ReactElement {
  return (
    <Form
      fill
      error={error}
      onSubmit={() => {
        if (!busy) {
          onSubmit();
        }
      }}
      actions={[
        { label: labels.cancel, variant: 'secondary', onClick: onCancel },
        { label: labels.submit, submit: true, disabled: busy },
      ]}
    >
      <Scroller className={styles.scroll} focusable={false}>
        <div className={styles.fields}>
          <ProviderFormItem field={metadata} />
          <ProviderFormItem field={authorization} />
          <ProviderFormItem field={token} />
          <ProviderFormItem field={userinfo} />
          <ProviderFormItem field={clientId} type="text" />
          <ProviderFormItem field={clientSecret} type="password" />
        </div>
      </Scroller>
    </Form>
  );
}
