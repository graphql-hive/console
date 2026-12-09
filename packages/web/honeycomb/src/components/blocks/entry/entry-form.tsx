import type { ReactElement, ReactNode } from 'react';
import {
  Button,
  Input,
  Tooltip,
  type IconName,
  type LinkAction,
} from '@graphql-hive/honeycomb-primitives';
import { Field, type FieldProps } from '../../forms/field/field';
import { Form } from '../../forms/form/form';
import { EntryCard, EntryFooterRow, type EntryFooter } from './entry-card';
import { entryStyles } from './entry.css';

export type EntryField = Pick<FieldProps, 'labelHelp' | 'labelLink'> & {
  /** The input's `name`, unique in the form. */
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  placeholder?: string;
  autoComplete?: string;
  value: string;
  onValueChange: (value: string) => void;
  error?: ReactNode;
};

/** Another way to sign in: Google, GitHub, Okta, single sign-on. */
export type EntryProvider = {
  icon: IconName;
  label: ReactNode;
  onClick: () => void;
  /** A note that stays up over the button: "You signed in with it last time." */
  note?: ReactNode;
};

export type EntryFormProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Top to bottom. Two fields in an array share a line. */
  fields: readonly (EntryField | readonly [EntryField, EntryField])[];
  /** The submit button's label, and its label while `busy`. */
  submit: { label: ReactNode; busyLabel: ReactNode };
  busy?: boolean;
  onSubmit: () => void;
  providers?: readonly EntryProvider[];
  /** The word between the form and the providers: "or". */
  orLabel?: ReactNode;
  footer?: EntryFooter;
  /** A lone link under the form: "Back to login". */
  link?: LinkAction;
};

function EntryFieldItem({ field, busy }: { field: EntryField; busy: boolean }): ReactElement {
  return (
    <Field
      label={field.label}
      labelHelp={field.labelHelp}
      labelLink={field.labelLink}
      error={field.error}
    >
      <Input
        name={field.name}
        type={field.type ?? 'text'}
        placeholder={field.placeholder}
        autoComplete={field.autoComplete}
        spellCheck={false}
        value={field.value}
        readOnly={busy}
        onChange={event => field.onValueChange(event.currentTarget.value)}
      />
    </Field>
  );
}

function EntryProviderItem({
  provider,
  busy,
}: {
  provider: EntryProvider;
  busy: boolean;
}): ReactElement {
  const button = (
    <Button icon={provider.icon} disabled={busy} onClick={provider.onClick}>
      {provider.label}
    </Button>
  );
  return provider.note ? (
    <Tooltip content={provider.note} open>
      {button}
    </Tooltip>
  ) : (
    button
  );
}

/** The form the sign-in, sign-up, single sign-on and reset password blocks share. Not exported from the package. */
export function EntryForm({
  title,
  description,
  fields,
  submit,
  busy = false,
  onSubmit,
  providers,
  orLabel,
  footer,
  link,
}: EntryFormProps): ReactElement {
  return (
    <EntryCard>
      <Form
        title={title}
        description={description}
        actions={[{ submit: true, label: busy ? submit.busyLabel : submit.label, disabled: busy }]}
        actionsLayout="stacked"
        onSubmit={onSubmit}
      >
        <div className={entryStyles.fields}>
          {fields.map(field =>
            'name' in field ? (
              <EntryFieldItem key={field.name} field={field} busy={busy} />
            ) : (
              <div key={field[0].name} className={entryStyles.pair}>
                <EntryFieldItem field={field[0]} busy={busy} />
                <EntryFieldItem field={field[1]} busy={busy} />
              </div>
            ),
          )}
        </div>
      </Form>
      {providers?.length ? (
        <>
          {orLabel ? <div className={entryStyles.or}>{orLabel}</div> : null}
          <div className={entryStyles.providers}>
            {providers.map((provider, index) => (
              <EntryProviderItem key={index} provider={provider} busy={busy} />
            ))}
          </div>
        </>
      ) : null}
      {footer ? <EntryFooterRow {...footer} /> : null}
      {link ? <EntryFooterRow link={link} /> : null}
    </EntryCard>
  );
}
