import type { ReactNode } from 'react';
import type { IconName } from '@graphql-hive/honeycomb-primitives';
import type { ToastOptions } from '../components/floating/toast/toast';

// The wording on these pages is today's, kept as Figma draws it.

export const entryAccount = { email: 'user@the-guild.dev', organization: 'the-guild' };

const noop = () => {};

const providerIcons: readonly (readonly [string, IconName])[] = [
  ['Google', 'google-logo'],
  ['GitHub', 'github-logo'],
  ['Okta', 'key'],
  ['SSO', 'openid-logo'],
];

export const entryProviders = (verb: 'Login' | 'Sign up') =>
  providerIcons.map(([name, icon]) => ({ icon, label: `${verb} with ${name}`, onClick: noop }));

export const lastUsedNote = 'You signed in with it last time.';

export const signInLabels = {
  title: 'Login',
  description: 'Sign in to your account',
  email: 'Email',
  emailPlaceholder: 'm@example.com',
  password: 'Password',
  submit: 'Sign in',
  submitting: 'Signing in...',
  or: 'or',
  signUpPrompt: "Don't have an account?",
};

export const signInLinks = {
  forgotPassword: { label: 'Forgot your password?', href: '#' },
  signUp: { label: 'Sign up', href: '#' },
};

export const signUpLabels = {
  title: 'Register',
  description: 'Enter your information to create an account',
  firstName: 'First name',
  firstNamePlaceholder: 'Max',
  lastName: 'Last name',
  lastNamePlaceholder: 'Robinson',
  email: 'Email',
  emailPlaceholder: 'm@example.com',
  password: 'Password',
  submit: 'Create an account',
  submitting: 'Creating account...',
  or: 'or',
  signInPrompt: 'Already have an account?',
};

export const signUpLinks = { signIn: { label: 'Sign in', href: '#' } };

export const entryErrors = {
  email: 'Invalid email address',
  emailExists: 'This email already exists. Please sign in instead.',
  passwordLength: 'Password must be at least 10 characters long.',
  passwordDigit: 'Password must contain at least one digit.',
};

export const ssoLabels = {
  title: 'Login with SSO',
  description: 'Sign in to your account with an organization slug',
  slug: 'Organization slug',
  slugPlaceholder: 'acme',
  slugHelp:
    'The organization slug is the unique identifier used in your organization\'s URLs. For instance, in app.graphql-hive.com/acme, "acme" is the slug.',
  slugHelpLabel: 'What is an organization slug?',
  submit: 'Sign in',
  submitting: 'Signing in...',
};

export const ssoBack = { label: 'Back to other sign-in options', href: '#' };

export const resetPasswordLabels = {
  email: {
    title: 'Reset your password',
    description: 'We will send you an email to reset your password',
    field: 'Email',
    placeholder: 'm@example.com',
    submit: 'Email me',
    submitting: '...',
  },
  password: {
    title: 'Change your password',
    description: 'Enter your new password',
    field: 'New password',
    submit: 'Change password',
    submitting: '...',
  },
};

export const resetPasswordBack = { label: 'Back to login', href: '#' };

export const resetPasswordSent = {
  title: 'Email sent',
  text: (
    <>
      A password reset email has been sent to <strong>{entryAccount.email}</strong>, if it exists in
      our system.
    </>
  ),
  note: "If you don't receive an email, try to reset your password again.",
};

type Notice = {
  title: string;
  description?: ReactNode;
  text?: ReactNode;
  link?: { label: string; href: string; target: string; rel: string };
  actions?: readonly string[];
  /** Which of `actions` is off, while its request is on its way. */
  busy?: number;
};

export const providerSignIn: Record<string, Notice> = {
  starting: {
    title: 'Starting OIDC Login Flow',
    description: 'You are being redirected to the identity provider for the-guild.',
  },
  'starting without slug': {
    title: 'Starting OIDC Login Flow',
    description: 'You are being redirected to your OIDC provider.',
  },
  'start failed': {
    title: 'OIDC Login Flow Failed',
    description: 'Auth request failed with status 500.',
  },
  'missing id': {
    title: 'Missing ID',
    description: 'You need to provide an OIDC ID to sign in.',
    link: { label: 'Learn how to login via OIDC', href: '#', target: '_blank', rel: 'noreferrer' },
  },
  continuing: {
    title: 'Continuing Google Authentication',
    description: 'You are being redirected to Hive Console.',
  },
  'failed by provider': {
    title: 'Google Authentication Failed',
    description: 'The sign-in provider reported an error. Please try again.',
  },
  'failed in another browser': {
    title: 'GitHub Authentication Failed',
    description: 'This sign-in was not started from this browser. Please try again.',
  },
  'failed not allowed': {
    title: 'OIDC Authentication Failed',
    description: "Please sign in through your organization's identity provider.",
  },
};

const verifyWaiting = (
  <>
    <strong>Please click on the link</strong> in the email we just sent you to confirm your email
    address.
  </>
);
const resend = ['Resend verification email', 'Logout'];

export const verifyEmail: Record<string, Notice> = {
  waiting: { title: 'Verify your email address', text: verifyWaiting, actions: resend },
  sending: { title: 'Verify your email address', text: verifyWaiting, actions: resend, busy: 0 },
  verifying: {
    title: 'Verifying your email address',
    description: 'This should only take a few seconds.',
  },
  success: {
    title: 'Success!',
    description: 'Your email address has been successfully verified.',
    actions: ['Continue'],
  },
  'link expired': {
    title: 'Email verification',
    text: 'The email verification link has expired.',
    actions: ['Continue'],
  },
  'link invalid': {
    title: 'Email verification',
    text: 'The email verification link is invalid.',
    actions: ['Continue'],
  },
  failed: {
    title: 'Failed to verify your email',
    text: 'There was an unexpected error when verifying your email address.',
    actions: resend,
  },
};

export const singleSignOn = {
  title: 'Single sign-on',
  text: "To access the organization's resources, authenticate your account with single sign-on.",
  action: 'Continue',
};

const failed500 = {
  tone: 'danger',
  title: 'An error occurred',
  description: 'Auth request failed with status 500.',
} as const;

/** The toasts each page's requests end in, by page. */
export const entryToasts = {
  signIn: {
    'invalid email or password': {
      tone: 'danger',
      title: 'Invalid email or password',
      description: 'Please check your email and password and try again.',
    },
    'sign in not allowed': {
      tone: 'danger',
      title: 'Sign in not allowed',
      description: 'Please contact support for assistance.',
    },
    'an error occurred': failed500,
  },
  signUp: {
    'sign up not allowed': {
      tone: 'danger',
      title: 'Sign up not allowed',
      description: 'Please contact support for assistance.',
    },
    'an error occurred': failed500,
  },
  sso: {
    'not found': {
      tone: 'danger',
      title: 'SSO integration not found',
      description: 'Your organization lacks an SSO integration or it does not exist.',
    },
    'rate limited': {
      tone: 'danger',
      title: 'Rate Limited',
      description: 'Please try again later.',
    },
  },
  resetPassword: {
    'email sent': {
      tone: 'success',
      title: 'Email sent',
      description: 'Please check your email to reset your password.',
    },
    'link expired': {
      tone: 'danger',
      title: 'Link expired',
      description: 'Please request a new password reset link.',
    },
    'password changed': {
      tone: 'success',
      title: 'Password changed',
      description: 'You can now sign in with your new password.',
    },
  },
  verifyEmail: {
    'email sent': {
      tone: 'success',
      title: 'Verification email sent',
      description: 'Please check your email inbox.',
    },
    'failed to send': {
      tone: 'neutral',
      title: 'Failed to send verification email',
      description: 'An unknown error occurred.',
    },
  },
  createOrganization: {
    created: {
      tone: 'success',
      title: 'the-guild created',
      description: 'You’re its owner, with the Admin role.',
    },
  },
  joinOrganization: {
    joined: {
      tone: 'success',
      title: 'You joined the-guild',
      description: 'Your role is Viewer.',
    },
  },
  ownershipTransfer: {
    accepted: {
      tone: 'success',
      title: 'You now own the-guild',
      description: 'Owner User is still a member.',
    },
    declined: {
      tone: 'neutral',
      title: 'Transfer declined',
      description: 'Owner User still owns the-guild.',
    },
  },
} satisfies Record<string, Record<string, ToastOptions>>;

const slugLabels = {
  slug: 'Organization slug',
  slugPlaceholder: 'my-organization',
  slugHelp: 'Lowercase letters, numbers and dashes, 50 at most.',
  submit: 'Create organization',
  submitting: 'Creating…',
};

export const createOrganization = {
  first: {
    labels: {
      ...slugLabels,
      title: 'Create your organization',
      description:
        'An organization holds your projects, its members and its billing. You become its owner with the Admin role, and you can invite people as soon as it exists.',
    },
    note: 'Expecting to join a team? Open the link in your invitation email instead. It adds you to their organization.',
  },
  extra: {
    labels: {
      ...slugLabels,
      title: 'Create an organization',
      description:
        'A separate organization with its own projects, members and billing. You become its owner with the Admin role.',
    },
    cancel: 'Cancel',
  },
  slugTaken: 'An organization already uses the-guild. Try another slug.',
  failed: 'Couldn’t create the organization. Try again in a moment.',
};

type Message = { title: string; text: string; action: string; secondaryAction?: string };

export const joinOrganization = {
  ask: {
    title: 'Join the-guild',
    description:
      'You’ve been invited to the-guild. Accepting adds this account to the organization with the role below.',
    organization: {
      name: 'the-guild',
      initials: 'TG',
      detail: 'Role: Viewer · Invitation for user@the-guild.dev',
    },
    decline: 'Not now',
    accept: 'Accept invitation',
    busy: 'Joining…',
    note: 'Not now keeps the invitation. It works until 11 Dec 2026.',
    failed: 'Couldn’t join the-guild. Try again in a moment.',
  },
  messages: {
    'signed-out': {
      title: 'Sign in to see your invitation',
      text: 'Invitations belong to one email address. Sign in, or create an account, with the address this invitation was sent to and you’ll come straight back here.',
      action: 'Sign in',
      secondaryAction: 'Create an account',
    },
    expired: {
      title: 'This invitation has expired',
      text: 'Invitations to the-guild work for 7 days and this one ended on 27 Nov 2026. Ask an admin of the-guild to send a new one.',
      action: 'Back to Hive',
    },
    'not-found': {
      title: 'This invitation link doesn’t work',
      text: 'It may have been withdrawn, replaced by a newer invitation or copied incompletely. Open the link from the most recent invitation email, or ask the person who invited you to send it again.',
      action: 'Back to Hive',
    },
    'wrong-account': {
      title: 'This invitation is for another account',
      text: 'You’re signed in as user@the-guild.dev and this invitation was sent to a different email address. Sign out, then sign in with the address that received it.',
      action: 'Sign out',
      secondaryAction: 'Back to Hive',
    },
    'already-member': {
      title: 'You’re already in the-guild',
      text: 'This account is a member of the-guild, so there’s nothing to accept.',
      action: 'Go to the-guild',
    },
    'sso-required': {
      title: 'the-guild requires single sign-on',
      text: 'Members of the-guild sign in through its identity provider. Sign in with SSO and the invitation will be waiting for you.',
      action: 'Sign in with SSO',
      secondaryAction: 'Back to Hive',
    },
    provisioned: {
      title: 'This account can’t join other organizations',
      text: 'user@the-guild.dev is managed by an organization’s identity provider, so it belongs to that organization only. Use a personal account to accept this invitation.',
      action: 'Sign out',
      secondaryAction: 'Back to Hive',
    },
    'couldnt-load': {
      title: 'Couldn’t check your invitation',
      text: 'Something went wrong on our side. Your invitation isn’t affected.',
      action: 'Try again',
    },
  } satisfies Record<string, Message>,
};

export const ownershipTransfer = {
  ask: {
    title: 'Take ownership of the-guild?',
    description:
      'Owner User wants to make you the owner of the-guild. Your role becomes Admin, and only the owner can transfer or delete the organization. Owner User stays a member with their current role.',
    organization: {
      name: 'the-guild',
      initials: 'TG',
      detail: 'Owner now: Owner User · Sent to user@the-guild.dev',
    },
    decline: 'Decline',
    accept: 'Accept ownership',
    busy: 'Accepting…',
    note: 'This request works for 24 hours after it was sent.',
    failed: 'Couldn’t record your answer. Try again in a moment.',
  },
  messages: {
    'not-found': {
      title: 'This transfer request is no longer open',
      text: 'Requests work for 24 hours, and end when they’re answered or when the owner sends a newer one. Nothing has changed in the-guild. Ask its owner to send a new request from the organization’s settings.',
      action: 'Go to the-guild',
    },
    'wrong-account': {
      title: 'This request is for another account',
      text: 'You’re signed in as user@the-guild.dev, which isn’t a member of this organization. Ownership requests go to one member. Sign out, then sign in with the account that received the email.',
      action: 'Sign out',
      secondaryAction: 'Back to Hive',
    },
    'couldnt-load': {
      title: 'Couldn’t check the transfer request',
      text: 'Something went wrong on our side. The request isn’t affected.',
      action: 'Try again',
    },
  } satisfies Record<string, Message>,
};

export const focusAccount = { email: entryAccount.email, signOut: 'Sign out' };
