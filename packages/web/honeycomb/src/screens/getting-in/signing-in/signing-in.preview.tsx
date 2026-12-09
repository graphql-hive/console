import type { ReactElement, ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import type { ToastOptions } from '../../../components/floating/toast/toast';
import { PageEntry } from '../../../components/layouts/page/page';
import { entryToasts, providerSignIn, verifyEmail } from '../../../fixtures/getting-in';
import { entryBrand } from '../../../fixtures/labels';
import { FixtureShell } from '../../fixture-shell';
import {
  NoticeState,
  providerSignInStates,
  ResetPasswordState,
  resetPasswordStates,
  ScreenToasts,
  SignInState,
  signInStates,
  SignUpState,
  signUpStates,
  SingleSignOnState,
  SsoState,
  ssoStates,
  verifyEmailStates,
} from '../getting-in-blocks';
import { gettingInPreviewStyles } from '../getting-in.preview.css';

export const nav: NavPath = 'Screens/GettingIn/SigningIn';

const toastControl = (toasts: Record<string, ToastOptions>) =>
  ({ type: 'radio', options: ['none', ...Object.keys(toasts)], default: 'none' }) as const;

function Entry({
  toasts = {},
  toast = 'none',
  children,
}: {
  toasts?: Record<string, ToastOptions>;
  toast?: string;
  children: ReactNode;
}): ReactElement {
  return (
    <ScreenToasts toasts={toasts} toast={toast}>
      <div className={gettingInPreviewStyles.frame}>
        <PageEntry chrome="brand" brand={entryBrand}>
          {children}
        </PageEntry>
      </div>
    </ScreenToasts>
  );
}

/** Figma's Screen / Sign in, on Page / Entry. A refused sign-in is a toast. */
export const SignIn = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: signInStates, default: 'default' },
    toast: toastControl(entryToasts.signIn),
  }),
  render: values => (
    <Entry toasts={entryToasts.signIn} toast={values.toast}>
      <SignInState state={values.state} />
    </Entry>
  ),
});

/** Figma's Screen / Sign up. */
export const SignUp = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: signUpStates, default: 'default' },
    toast: toastControl(entryToasts.signUp),
  }),
  render: values => (
    <Entry toasts={entryToasts.signUp} toast={values.toast}>
      <SignUpState state={values.state} />
    </Entry>
  ),
});

/** Figma's Screen / Sign in with SSO. */
export const SignInWithSso = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: ssoStates, default: 'default' },
    toast: toastControl(entryToasts.sso),
  }),
  render: values => (
    <Entry toasts={entryToasts.sso} toast={values.toast}>
      <SsoState state={values.state} />
    </Entry>
  ),
});

/** Figma's Screen / Single sign-on: signed in, so the Header is on top, with no Sidebar. */
export const SingleSignOn = createPreview({
  layout: 'fullscreen',
  render: () => (
    <FixtureShell scope="organization">
      {chrome => (
        <PageEntry chrome="header" header={chrome.header}>
          <SingleSignOnState />
        </PageEntry>
      )}
    </FixtureShell>
  ),
});

/** Figma's Screen / Provider sign-in. */
export const ProviderSignIn = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: providerSignInStates, default: 'starting' },
  }),
  render: values => (
    <Entry>
      <NoticeState notices={providerSignIn} state={values.state} />
    </Entry>
  ),
});

/** Figma's Screen / Reset password. */
export const ResetPassword = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: resetPasswordStates, default: 'ask' },
    toast: toastControl(entryToasts.resetPassword),
  }),
  render: values => (
    <Entry toasts={entryToasts.resetPassword} toast={values.toast}>
      <ResetPasswordState state={values.state} />
    </Entry>
  ),
});

/** Figma's Screen / Verify email. */
export const VerifyEmail = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: verifyEmailStates, default: 'waiting' },
    toast: toastControl(entryToasts.verifyEmail),
  }),
  render: values => (
    <Entry toasts={entryToasts.verifyEmail} toast={values.toast}>
      <NoticeState notices={verifyEmail} state={values.state} />
    </Entry>
  ),
});
