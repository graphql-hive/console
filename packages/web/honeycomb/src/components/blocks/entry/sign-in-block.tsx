import type { ReactElement, ReactNode } from 'react';
import type { LinkAction } from '@graphql-hive/honeycomb-primitives';
import { EntryForm, type EntryProvider } from './entry-form';

export type SignInValues = { email: string; password: string };

export type SignInBlockProps = {
  values: SignInValues;
  onValuesChange: (values: SignInValues) => void;
  /** What is wrong with a value, under its field. A refused sign-in is a toast, not this. */
  errors?: Partial<Record<keyof SignInValues, ReactNode>>;
  /** The request is on its way: the button reads `labels.submitting` and nothing can be sent. */
  busy?: boolean;
  onSubmit: () => void;
  /** The other ways in, in order. Leave them out for email and password only. */
  providers?: readonly EntryProvider[];
  /** The link at the end of the Password label: "Forgot your password?". */
  forgotPassword: LinkAction;
  /** The link to the sign-up page: "Sign up". */
  signUp: LinkAction;
  labels: {
    title: ReactNode;
    description: ReactNode;
    email: string;
    emailPlaceholder: string;
    password: string;
    submit: ReactNode;
    submitting: ReactNode;
    /** Between the form and the providers: "or". */
    or: ReactNode;
    /** Before the sign-up link: "Don't have an account?". */
    signUpPrompt: ReactNode;
  };
};

/** Figma's Sign in block: email and password, the other ways in, and the way to the sign-up page. */
export function SignInBlock({
  values,
  onValuesChange,
  errors,
  busy,
  onSubmit,
  providers,
  forgotPassword,
  signUp,
  labels,
}: SignInBlockProps): ReactElement {
  return (
    <EntryForm
      title={labels.title}
      description={labels.description}
      fields={[
        {
          name: 'email',
          label: labels.email,
          type: 'email',
          placeholder: labels.emailPlaceholder,
          autoComplete: 'email',
          value: values.email,
          onValueChange: email => onValuesChange({ ...values, email }),
          error: errors?.email,
        },
        {
          name: 'password',
          label: labels.password,
          type: 'password',
          autoComplete: 'current-password',
          value: values.password,
          onValueChange: password => onValuesChange({ ...values, password }),
          error: errors?.password,
          labelLink: forgotPassword,
        },
      ]}
      submit={{ label: labels.submit, busyLabel: labels.submitting }}
      busy={busy}
      onSubmit={onSubmit}
      providers={providers}
      orLabel={labels.or}
      footer={{ text: labels.signUpPrompt, link: signUp }}
    />
  );
}
