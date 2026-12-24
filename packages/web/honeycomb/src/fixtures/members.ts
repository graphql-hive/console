import type { InvitationEntry } from '../components/blocks/members/members';

const resend = { label: 'Resend', onClick: () => undefined };

/** The invitations of `acme` that are still waiting. */
export const invitationRows: InvitationEntry[] = [
  { email: 'alex@acme.example', role: 'Viewer', status: 'expires in 4 days', action: resend },
  { email: 'kim@acme.example', role: 'Admin', status: 'expires in 6 days', action: resend },
];

export const invitationRowsExpired: InvitationEntry[] = [
  { ...invitationRows[0]!, status: 'expired 2 days ago', tone: 'warning' },
  invitationRows[1]!,
];

export const invitationRowsEmailFailed: InvitationEntry[] = [
  invitationRows[0]!,
  { ...invitationRows[1]!, status: 'email didn’t arrive', tone: 'danger' },
];

export const invitationRowsOverflow: InvitationEntry[] = [
  ...invitationRows,
  { email: 'sam@acme.example', role: 'Viewer', status: 'expires tomorrow', action: resend },
];

export const invitationRowsLong: InvitationEntry[] = [
  {
    email: 'integration-tests+preview-environments@acme-corporation.example',
    role: 'Viewer',
    status: 'expires in 4 days',
    action: resend,
  },
  {
    email: 'platform-engineering-oncall-rotation@beta-industries.example',
    role: 'A custom role with a long name for contractors',
    status: 'email didn’t arrive after three attempts',
    tone: 'danger',
    action: resend,
  },
];

export const invitationRowsReadOnly: InvitationEntry[] = invitationRows.map(row => ({
  ...row,
  action: { ...resend, disabled: true },
}));

export const memberRoles = '2 admins, 4 viewers, 6 in custom roles.';
