import type { ReactElement, ReactNode } from 'react';
import type { LinkAction } from '@graphql-hive/honeycomb-primitives';
import { EntryForm, type EntryProvider } from './entry-form';

export type SignUpValues = { firstName: string; lastName: string; email: string; password: string };

export type SignUpBlockProps = {
  values: SignUpValues;
  onValuesChange: (values: SignUpValues) => void;
  /** What is wrong with a value, under its field. A refused sign-up is a toast, not this. */
  errors?: Partial<Record<keyof SignUpValues, ReactNode>>;
  /** The request is on its way: the button reads `labels.submitting` and nothing can be sent. */
  busy?: boolean;
  onSubmit: () => void;
  /** The other ways in, in order. Leave them out for email and password only. */
  providers?: readonly EntryProvider[];
  /** The link to the sign-in page: "Sign in". */
  signIn: LinkAction;
  labels: {
    title: ReactNode;
    description: ReactNode;
    firstName: string;
    firstNamePlaceholder: string;
    lastName: string;
    lastNamePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    password: string;
    submit: ReactNode;
    submitting: ReactNode;
    /** Between the form and the providers: "or". */
    or: ReactNode;
    /** Before the sign-in link: "Already have an account?". */
    signInPrompt: ReactNode;
  };
};

/** Figma's Sign up block: a name, email and password, the other ways in, and the way to the sign-in page. */
export function SignUpBlock({
  values,
  onValuesChange,
  errors,
  busy,
  onSubmit,
  providers,
  signIn,
  labels,
}: SignUpBlockProps): ReactElement {
  const set = (key: keyof SignUpValues) => (value: string) =>
    onValuesChange({ ...values, [key]: value });
  return (
    <EntryForm
      title={labels.title}
      description={labels.description}
      fields={[
        [
          {
            name: 'firstName',
            label: labels.firstName,
            placeholder: labels.firstNamePlaceholder,
            autoComplete: 'given-name',
            value: values.firstName,
            onValueChange: set('firstName'),
            error: errors?.firstName,
          },
          {
            name: 'lastName',
            label: labels.lastName,
            placeholder: labels.lastNamePlaceholder,
            autoComplete: 'family-name',
            value: values.lastName,
            onValueChange: set('lastName'),
            error: errors?.lastName,
          },
        ],
        {
          name: 'email',
          label: labels.email,
          type: 'email',
          placeholder: labels.emailPlaceholder,
          autoComplete: 'email',
          value: values.email,
          onValueChange: set('email'),
          error: errors?.email,
        },
        {
          name: 'password',
          label: labels.password,
          type: 'password',
          autoComplete: 'new-password',
          value: values.password,
          onValueChange: set('password'),
          error: errors?.password,
        },
      ]}
      submit={{ label: labels.submit, busyLabel: labels.submitting }}
      busy={busy}
      onSubmit={onSubmit}
      providers={providers}
      orLabel={labels.or}
      footer={{ text: labels.signInPrompt, link: signIn }}
    />
  );
}
