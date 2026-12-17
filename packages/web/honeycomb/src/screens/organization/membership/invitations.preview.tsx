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
import { invitationsBlockLabels, membership } from '../../../fixtures/membership';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  DeleteInvitationDocument,
  invite,
  OrganizationMembershipDocument,
  toInvitations,
  toRoleOptions,
} from '../../../fixtures/queries/membership';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { InviteSheet, MembershipNoAccess } from './membership-state';

export const nav: NavPath = 'Screens/Organization/Membership/Invitations';

const states = ['default', 'none', 'loading', 'couldn’t load', 'no access'] as const;
const dialogs = ['none', 'invite', 'delete'] as const;

type Values = { state: (typeof states)[number]; dialog: (typeof dialogs)[number] };

const text = membership.invitations;

export function Invitations({ state, dialog }: Values): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationMembershipDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const noAccess = state === 'no access' || data?.viewerCanManageInvitations === false;
  const waiting = state === 'none' ? [] : toInvitations(data, nectar.now);
  const [inviting, setInviting] = useState(dialog === 'invite');
  const [deleting, setDeleting] = useState(dialog === 'delete' ? waiting[0]?.id : undefined);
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
      {...shell}
      startOn={{ section: 'Membership', page: 'Invitations' }}
      action={noAccess ? undefined : { label: membership.invite, onClick: () => setInviting(true) }}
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
          {noAccess ? (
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
            roles={toRoleOptions(data)}
            onSend={(email, role) => {
              const refused = invite(organization, email, role);
              if (refused) {
                return refused;
              }
              setInviting(false);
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
                const refused = send(DeleteInvitationDocument, {
                  input: {
                    organization: { bySelector: { organizationSlug: organization } },
                    email: target.email,
                  },
                });
                setDeleting(undefined);
                toasts.add(
                  refused
                    ? { tone: 'danger', title: refused }
                    : { tone: 'success', title: text.delete.done(target.email) },
                );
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
 * Figma's Screen / Org invitations, on Page / Wide, with nectar's invitations. Invite member opens
 * the sheet, and a sent invitation joins the list, there and on every other screen. A newer
 * invitation to the same address replaces the old one.
 */
export const InvitationsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <Invitations key={`${state} ${dialog}`} state={state} dialog={dialog} />
      </ToastProvider>
    </Session>
  ),
});
