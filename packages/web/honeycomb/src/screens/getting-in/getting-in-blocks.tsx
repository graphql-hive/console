import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { ToastProvider, useToast, type ToastOptions } from '@graphql-hive/honeycomb-primitives';
import { EntryNoticeBlock } from '../../components/blocks/entry/entry-notice-block';
import { ResetPasswordBlock } from '../../components/blocks/entry/reset-password-block';
import { SignInBlock } from '../../components/blocks/entry/sign-in-block';
import { SignUpBlock } from '../../components/blocks/entry/sign-up-block';
import { SsoBlock } from '../../components/blocks/entry/sso-block';
import { CreateOrganizationForm } from '../../components/blocks/organization-entry/create-organization-form';
import { JoinOrganization } from '../../components/blocks/organization-entry/join-organization';
import type { OrganizationRequestProps } from '../../components/blocks/organization-entry/organization-request';
import { OwnershipTransfer } from '../../components/blocks/organization-entry/ownership-transfer';
import {
  createOrganization,
  entryAccount,
  entryErrors,
  entryProviders,
  joinOrganization,
  lastUsedNote,
  ownershipTransfer,
  providerSignIn,
  resetPasswordBack,
  resetPasswordLabels,
  resetPasswordSent,
  signInLabels,
  signInLinks,
  signUpLabels,
  signUpLinks,
  singleSignOn,
  ssoBack,
  ssoLabels,
  verifyEmail,
} from '../../fixtures/getting-in';
import { toastLabels } from '../../fixtures/labels';

// Figma's block states on fixture data, for the block previews and the screens. Not components to ship.

const noop = () => {};
const password = 'correct-horse';

/** Holds a value that starts over when the preview's state control changes. */
function useStateValue<Value>(state: string, start: Value): [Value, (value: Value) => void] {
  const [held, setHeld] = useState({ state, value: start });
  if (held.state !== state) {
    setHeld({ state, value: start });
    return [start, value => setHeld({ state, value })];
  }
  return [held.value, value => setHeld({ state, value })];
}

export const signInStates = [
  'default',
  'email only',
  'last used',
  'sso organization',
  'signing in',
  'invalid email',
  'filled',
] as const;

export function SignInState({ state }: { state: (typeof signInStates)[number] }): ReactElement {
  const filled = state === 'signing in' || state === 'filled';
  const [values, setValues] = useStateValue(state, {
    email: filled ? entryAccount.email : state === 'invalid email' ? 'sam@example' : '',
    password: filled ? password : '',
  });
  const providers = entryProviders('Login').map((provider, index) => ({
    ...provider,
    label:
      state === 'sso organization' && index === 3
        ? `${provider.label} (${entryAccount.organization})`
        : provider.label,
    note: state === 'last used' && index === 0 ? lastUsedNote : undefined,
  }));
  return (
    <SignInBlock
      values={values}
      onValuesChange={setValues}
      errors={state === 'invalid email' ? { email: entryErrors.email } : undefined}
      busy={state === 'signing in'}
      onSubmit={noop}
      providers={state === 'email only' ? undefined : providers}
      forgotPassword={signInLinks.forgotPassword}
      signUp={signInLinks.signUp}
      labels={signInLabels}
    />
  );
}

export const signUpStates = [
  'default',
  'email only',
  'field errors',
  'email exists',
  'creating',
  'filled',
] as const;

export function SignUpState({ state }: { state: (typeof signUpStates)[number] }): ReactElement {
  const empty = state === 'default' || state === 'email only';
  const [values, setValues] = useStateValue(state, {
    firstName: empty ? '' : 'User',
    lastName: empty ? '' : 'Example',
    email: empty ? '' : state === 'field errors' ? 'sam@example' : entryAccount.email,
    password: empty ? '' : state === 'field errors' ? 'secret' : password,
  });
  return (
    <SignUpBlock
      values={values}
      onValuesChange={setValues}
      errors={
        state === 'field errors'
          ? { email: entryErrors.email, password: entryErrors.passwordLength }
          : state === 'email exists'
            ? { email: entryErrors.emailExists }
            : undefined
      }
      busy={state === 'creating'}
      onSubmit={noop}
      providers={state === 'email only' ? undefined : entryProviders('Sign up')}
      signIn={signUpLinks.signIn}
      labels={signUpLabels}
    />
  );
}

export const ssoStates = ['default', 'filled', 'signing in'] as const;

export function SsoState({ state }: { state: (typeof ssoStates)[number] }): ReactElement {
  const [value, setValue] = useStateValue(
    state,
    state === 'default' ? '' : entryAccount.organization,
  );
  return (
    <SsoBlock
      value={value}
      onValueChange={setValue}
      busy={state === 'signing in'}
      onSubmit={noop}
      back={ssoBack}
      labels={ssoLabels}
    />
  );
}

export const resetPasswordStates = [
  'ask',
  'ask empty',
  'sending',
  'email sent',
  'new password',
  'new password filled',
  'password error',
  'changing',
] as const;

type ResetPasswordStateName = (typeof resetPasswordStates)[number];

const resetValue: Record<ResetPasswordStateName, string> = {
  ask: entryAccount.email,
  'ask empty': '',
  sending: entryAccount.email,
  'email sent': '',
  'new password': '',
  'new password filled': password,
  'password error': 'tenletters',
  changing: password,
};

export function ResetPasswordState({ state }: { state: ResetPasswordStateName }): ReactElement {
  const [value, setValue] = useStateValue(state, resetValue[state]);
  if (state === 'email sent') {
    return <EntryNoticeBlock {...resetPasswordSent} />;
  }
  const step =
    state === 'ask' || state === 'ask empty' || state === 'sending' ? 'email' : 'password';
  return (
    <ResetPasswordBlock
      step={step}
      value={value}
      onValueChange={setValue}
      error={state === 'password error' ? entryErrors.passwordDigit : undefined}
      busy={state === 'sending' || state === 'changing'}
      onSubmit={noop}
      back={resetPasswordBack}
      labels={resetPasswordLabels[step]}
    />
  );
}

export const providerSignInStates = Object.keys(providerSignIn);
export const verifyEmailStates = Object.keys(verifyEmail);

export function NoticeState({
  notices,
  state,
}: {
  notices: typeof providerSignIn;
  state: string;
}): ReactElement {
  const { actions, busy, ...notice } = notices[state] ?? { title: state };
  return (
    <EntryNoticeBlock
      {...notice}
      actions={actions?.map((label, index) => ({ label, onClick: noop, disabled: busy === index }))}
    />
  );
}

export function SingleSignOnState(): ReactElement {
  return (
    <EntryNoticeBlock
      layout="centered"
      icon="lock"
      title={singleSignOn.title}
      text={singleSignOn.text}
      actions={[{ label: singleSignOn.action, onClick: noop }]}
    />
  );
}

export const createOrganizationStates = [
  'empty',
  'filled',
  'slug-taken',
  'failed',
  'creating',
] as const;

export function CreateOrganizationState({
  run,
  state,
  onCreate,
}: {
  run: 'first' | 'extra';
  state: (typeof createOrganizationStates)[number];
  /** Creates the organization. Answers with what was wrong with the slug, or why it was refused. */
  onCreate?: (slug: string) => { slug?: string; refused?: string };
}): ReactElement {
  const [value, setValue] = useStateValue(
    state,
    state === 'empty' ? '' : entryAccount.organization,
  );
  const [answer, setAnswer] = useStateValue<{ slug?: string; refused?: string }>(state, {});
  return (
    <CreateOrganizationForm
      value={value}
      onValueChange={next => {
        setValue(next);
        setAnswer({});
      }}
      slugError={state === 'slug-taken' ? createOrganization.slugTaken : answer.slug}
      error={state === 'failed' ? createOrganization.failed : answer.refused}
      busy={state === 'creating'}
      onSubmit={() => {
        setAnswer(onCreate?.(value.trim()) ?? {});
      }}
      cancel={
        run === 'extra' ? { label: createOrganization.extra.cancel, onClick: noop } : undefined
      }
      note={run === 'first' ? createOrganization.first.note : undefined}
      labels={createOrganization[run].labels}
    />
  );
}

type Request = typeof joinOrganization.ask;
type Messages = Record<
  string,
  { title: string; text: string; action: string; secondaryAction?: string }
>;

const requestProps = (
  { ask, messages }: { ask: Request; messages: Messages },
  state: string,
  busy: string,
): OrganizationRequestProps => {
  const message = messages[state];
  if (message) {
    return {
      state: 'message',
      title: message.title,
      text: message.text,
      action: { label: message.action, onClick: noop },
      secondaryAction: message.secondaryAction
        ? { label: message.secondaryAction, onClick: noop }
        : undefined,
    };
  }
  if (state === 'loading') {
    return { state: 'loading' };
  }
  return {
    state: 'ask',
    title: ask.title,
    description: ask.description,
    error: state === 'failed' ? ask.failed : undefined,
    organization: ask.organization,
    busy: state === busy,
    decline: { label: ask.decline, onClick: noop },
    accept: { label: ask.accept, busyLabel: ask.busy, onClick: noop },
    note: ask.note,
  };
};

export const joinOrganizationStates = [
  'valid',
  'joining',
  'failed',
  'signed-out',
  'expired',
  'not-found',
  'wrong-account',
  'already-member',
  'sso-required',
  'provisioned',
  'loading',
  'couldnt-load',
] as const;

export function JoinOrganizationState({ state }: { state: string }): ReactElement {
  return <JoinOrganization {...requestProps(joinOrganization, state, 'joining')} />;
}

export const ownershipTransferStates = [
  'ask',
  'answering',
  'failed',
  'not-found',
  'wrong-account',
  'loading',
  'couldnt-load',
] as const;

export function OwnershipTransferState({ state }: { state: string }): ReactElement {
  return <OwnershipTransfer {...requestProps(ownershipTransfer, state, 'answering')} />;
}

function ToastOnChange({ toast }: { toast: ToastOptions | undefined }): null {
  const { add, close } = useToast();
  useEffect(() => {
    if (!toast) {
      return;
    }
    const id = add(toast);
    return () => close(id);
  }, [toast, add, close]);
  return null;
}

/** Shows the toast picked by a screen's `toast` control, and takes it down when another is picked. */
export function ScreenToasts({
  toasts,
  toast,
  children,
}: {
  toasts: Record<string, ToastOptions>;
  toast: string;
  children: ReactNode;
}): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <ToastOnChange toast={toasts[toast]} />
      {children}
    </ToastProvider>
  );
}
