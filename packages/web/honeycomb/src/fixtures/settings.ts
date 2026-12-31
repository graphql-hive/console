import type { SettingsActionBlockProps } from '../components/blocks/settings/settings-action-block';

type Shown = Pick<
  SettingsActionBlockProps,
  'label' | 'status' | 'description' | 'fields' | 'actions'
>;

const noop = () => {};

export const settingsOrganization = 'acme';
const org = settingsOrganization;

/** Figma's blocks on SettingsActionBlock, each state as it is drawn. */
export const settingsActionBlocks = {
  'transfer · default': {
    label: 'Transfer ownership',
    description: `You own ${org}. Hand it to another member: they get an email and have 24 hours to accept. You keep your access, but only the owner can delete the organization.`,
    actions: [{ label: 'Transfer ownership', onClick: noop }],
  },
  'transfer · pending': {
    label: 'Transfer ownership',
    status: { tone: 'warning', label: 'Waiting for acceptance' },
    description:
      'Waiting for Mira Patel (mira@example.com) to accept. The request expires on 30 Nov 2026 at 18:09. Until they accept, you are still the owner.',
    actions: [{ label: 'Cancel transfer', onClick: noop }],
  },
  'leave · default': {
    label: 'Leave organization',
    description: `You are a member of ${org}. Leaving removes your access to its projects and targets. To come back, an admin has to invite you again.`,
    actions: [{ label: 'Leave organization', variant: 'danger', onClick: noop }],
  },
  'leave · owner': {
    label: 'Leave organization',
    description: `You own ${org}, so you can’t leave it. Transfer ownership to another member first.`,
    actions: [{ label: 'Leave organization', disabled: true, onClick: noop }],
  },
  'leave · single sign-on': {
    label: 'Leave organization',
    description: `Your account in ${org} comes from its single sign-on provider, so you can’t leave here. Ask an admin to remove you at the provider.`,
    actions: [{ label: 'Leave organization', disabled: true, onClick: noop }],
  },
  'github · connected': {
    label: 'GitHub',
    status: { tone: 'success', label: 'Connected' },
    description: `Connected by Sam Rivera on 3 Nov 2026. Hive can report checks on 12 repositories in the ${org} GitHub organization.`,
    actions: [
      { label: 'Adjust permissions', onClick: noop },
      { label: 'Disconnect GitHub', variant: 'danger', onClick: noop },
    ],
  },
  'github · not connected': {
    label: 'GitHub',
    description: `Connect the Hive GitHub App so schema checks report on pull requests and commits. One connection covers every project in ${org}.`,
    actions: [{ label: 'Connect GitHub', onClick: noop }],
  },
  'github · view only': {
    label: 'GitHub',
    description: 'Not connected. Connecting GitHub needs the Manage GitHub integration permission.',
    actions: [{ label: 'Connect GitHub', disabled: true, onClick: noop }],
  },
  'github · loading': {
    label: 'GitHub',
    description: 'Checking the GitHub connection…',
  },
  'slack · connected': {
    label: 'Slack',
    status: { tone: 'success', label: 'Connected' },
    description:
      'Notification channels can post to your Slack workspace. Channels are set up in Notifications › Channels.',
    actions: [{ label: 'Disconnect Slack', variant: 'danger', onClick: noop }],
  },
  'slack · not connected': {
    label: 'Slack',
    description: 'Connect Slack so notification channels can post schema changes and alerts to it.',
    actions: [{ label: 'Connect Slack', onClick: noop }],
  },
  'slack · view only': {
    label: 'Slack',
    description: 'Not connected. Connecting Slack needs the Manage Slack integration permission.',
    actions: [{ label: 'Connect Slack', disabled: true, onClick: noop }],
  },
  'slack · loading': {
    label: 'Slack',
    description: 'Checking the Slack connection…',
  },
  'provider · connected': {
    label: 'Provider',
    status: { tone: 'success', label: 'Connected' },
    description:
      'OpenID Connect, through acme.okta.com. Give these two addresses to your identity provider.',
    fields: [
      {
        label: 'Sign-in redirect URI',
        value: 'https://app.graphql-hive.com/auth/callback/oidc',
      },
      {
        label: 'Sign-in page for members',
        value: 'https://app.graphql-hive.com/auth/oidc?id=7c1f0c5e',
      },
    ],
    actions: [
      { label: 'Edit provider', onClick: noop },
      { label: 'Disconnect', variant: 'danger', onClick: noop },
    ],
  },
  'provider · not connected': {
    label: 'Provider',
    description:
      'No provider is connected. Connect Okta, Microsoft Entra ID or any OpenID Connect provider, and members sign in through it. Verified domains, joining rules and SCIM appear here once it is connected.',
    actions: [{ label: 'Connect a provider', variant: 'primary', onClick: noop }],
  },
  'provider · loading': {
    label: 'Provider',
    description: 'Loading the provider…',
  },
  'delete · default': {
    label: 'Delete organization',
    description: `Deletes every project, target and schema version in ${org}, with all of its usage data. This can’t be undone.`,
    actions: [{ label: 'Delete organization', variant: 'danger', onClick: noop }],
  },
} satisfies Record<string, Shown>;
