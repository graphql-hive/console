import type { SettingsActionBlockProps } from '../components/blocks/settings/settings-action-block';

type Shown = Pick<SettingsActionBlockProps, 'label' | 'status' | 'description' | 'actions'>;

const noop = () => {};

/** Figma's Transfer ownership, Leave organization and GitHub blocks, each state as it is drawn. */
export const settingsActionBlocks = {
  'transfer · default': {
    label: 'Transfer ownership',
    description:
      'You own the-guild. Hand it to another member: they get an email and have 24 hours to accept. You keep your access, but only the owner can delete the organization.',
    actions: [{ label: 'Transfer ownership', onClick: noop }],
  },
  'transfer · pending': {
    label: 'Transfer ownership',
    status: { tone: 'warning', label: 'Waiting for acceptance' },
    description:
      'Waiting for User (user@the-guild.dev) to accept. The request expires on 30 Nov 2026 at 18:09. Until they accept, you are still the owner.',
    actions: [{ label: 'Cancel transfer', onClick: noop }],
  },
  'leave · default': {
    label: 'Leave organization',
    description:
      'You are a member of the-guild. Leaving removes your access to its projects and targets. To come back, an admin has to invite you again.',
    actions: [{ label: 'Leave organization', variant: 'danger', onClick: noop }],
  },
  'leave · owner': {
    label: 'Leave organization',
    description:
      'You own the-guild, so you can’t leave it. Transfer ownership to another member first.',
    actions: [{ label: 'Leave organization', disabled: true, onClick: noop }],
  },
  'leave · single sign-on': {
    label: 'Leave organization',
    description:
      'Your account in the-guild comes from its single sign-on provider, so you can’t leave here. Ask an admin to remove you at the provider.',
    actions: [{ label: 'Leave organization', disabled: true, onClick: noop }],
  },
  'github · connected': {
    label: 'GitHub',
    status: { tone: 'success', label: 'Connected' },
    description:
      'Connected by User on 3 Nov 2026. Hive can report checks on 12 repositories in the the-guild GitHub organization.',
    actions: [
      { label: 'Adjust permissions', onClick: noop },
      { label: 'Disconnect GitHub', variant: 'danger', onClick: noop },
    ],
  },
  'github · not connected': {
    label: 'GitHub',
    description:
      'Connect the Hive GitHub App so schema checks report on pull requests and commits. One connection covers every project in the-guild.',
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
} satisfies Record<string, Shown>;
