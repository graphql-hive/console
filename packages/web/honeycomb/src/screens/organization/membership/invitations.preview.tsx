import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import {
  InvitationsBlock,
  type InvitationRow,
} from '../../../components/blocks/membership/invitations-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import {
  invitationsBlockLabels,
  membership,
  membershipInvitations,
} from '../../../fixtures/membership';
import { FixtureShell } from '../../fixture-shell';
import { InviteSheet, MembershipNoAccess } from './membership-state';

export const nav: NavPath = 'Screens/Organization/Membership/Invitations';

const states = ['default', 'none', 'loading', 'couldn’t load', 'no access'] as const;
const dialogs = ['none', 'invite', 'delete'] as const;

type Values = { state: (typeof states)[number]; dialog: (typeof dialogs)[number] };

const text = membership.invitations;

export function Invitations({ state, dialog }: Values): ReactElement {
  const [waiting, setWaiting] = useState(state === 'none' ? [] : membershipInvitations);
  const [inviting, setInviting] = useState(dialog === 'invite');
  const [deleting, setDeleting] = useState(dialog === 'delete' ? 'tomas' : undefined);
  const [retried, setRetried] = useState(false);
  const toasts = useToast();

  const rows: InvitationRow[] = waiting.map(invitation => ({
    ...invitation,
    actions: [
      {
        id: 'copy',
        label: text.menu.copy,
        disabled: invitation.expired,
        onSelect: () => toasts.add({ title: text.copied }),
      },
      {
        id: 'delete',
        label: text.menu.delete,
        tone: 'danger' as const,
        onSelect: () => setDeleting(invitation.id),
      },
    ],
  }));
  const target = waiting.find(invitation => invitation.id === deleting);

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Membership', page: 'Invitations' }}
      action={
        state === 'no access'
          ? undefined
          : { label: membership.invite, onClick: () => setInviting(true) }
      }
    >
      {({ toolbar }) => (
        <PageWide
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={membership.overline}
              title={text.title}
              lede={text.lede}
            />
          }
        >
          {state === 'no access' ? (
            <MembershipNoAccess page={text.title} />
          ) : (
            <InvitationsBlock
              // Figma draws neither loading nor couldn't load for Invitations: stand-ins.
              state={
                state === 'loading'
                  ? 'loading'
                  : state === 'couldn’t load' && !retried
                    ? 'error'
                    : rows.length === 0
                      ? 'empty'
                      : 'populated'
              }
              invitations={rows}
              count={text.count(rows.length)}
              onInvite={() => setInviting(true)}
              onRetry={() => setRetried(true)}
              labels={invitationsBlockLabels}
            />
          )}
          <InviteSheet
            open={inviting}
            onOpenChange={setInviting}
            onSent={email => {
              setInviting(false);
              setWaiting(now => [
                {
                  id: email,
                  email,
                  role: 'Viewer',
                  emailStatus: { tone: 'success', label: 'Sent' },
                  expires: '16 Dec 2026',
                },
                ...now.filter(other => other.email !== email),
              ]);
              toasts.add({ tone: 'success', title: text.form.sent(email) });
            }}
          />
          {target ? (
            <ConfirmDialog
              open
              title={text.delete.title(target.email)}
              labels={{ cancel: membership.roleFields.cancel, confirm: text.delete.submit }}
              onCancel={() => setDeleting(undefined)}
              onConfirm={() => {
                setWaiting(now => now.filter(other => other.id !== target.id));
                setDeleting(undefined);
                toasts.add({ tone: 'success', title: text.delete.done(target.email) });
              }}
            >
              {text.delete.body}
            </ConfirmDialog>
          ) : null}
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org invitations, on Page / Wide. Invite member opens the sheet, and a sent
 * invitation joins the list. A newer invitation to the same address replaces the old one.
 */
export const InvitationsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Invitations key={`${values.state} ${values.dialog}`} {...values} />
    </ToastProvider>
  ),
});
