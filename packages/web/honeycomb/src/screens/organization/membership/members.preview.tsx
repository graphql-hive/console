import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { DataBlock } from '../../../components/blocks/block/data-block';
import {
  MembersBlock,
  type MemberEntry,
} from '../../../components/blocks/membership/members-block';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { TransferOwnershipForm } from '../../../components/forms/transfer-ownership-form/transfer-ownership-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { dataBlockLabels, filterRowLabels, toastLabels } from '../../../fixtures/labels';
import {
  membersBlockLabels,
  membership,
  membershipScimMatches,
} from '../../../fixtures/membership';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  AssignMemberRoleDocument,
  ConfirmScimManagementDocument,
  invite,
  OrganizationMembershipDocument,
  RemoveMemberDocument,
  RequestOwnershipTransferDocument,
  toMembers,
  toMembershipStats,
  toRoleOptions,
  type MembershipMember,
} from '../../../fixtures/queries/membership';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { InviteSheet, RoleDialog } from './membership-state';
import { membershipPreviewStyles as styles } from './membership.preview.css';

export const nav: NavPath = 'Screens/Organization/Membership/Members';

const states = [
  'default',
  'SCIM matches',
  'only SCIM matches',
  'view only',
  'nothing matches',
  'loading',
  'couldn’t load',
] as const;

const dialogs = [
  'none',
  'change role',
  'change role, selected resources',
  'remove',
  'let SCIM manage',
  'transfer ownership',
  'invite',
] as const;

type State = (typeof states)[number];
type DialogName = (typeof dialogs)[number];
type Values = { state: State; dialog: DialogName };

const text = membership.members;
const fields = membership.roleFields;

type Open = { dialog: DialogName; id: string };

// Two accounts SCIM matched that nobody confirmed, drawn by Figma: stand-ins beside nectar's members.
const matches: MembershipMember[] = membershipScimMatches.map(member => ({
  ...member,
  owner: false,
  roleId: '',
}));
const standIn = (id: string) => matches.some(member => member.id === id);

function TransferDialog({
  member,
  members,
  organization,
  onClose,
  onDone,
}: {
  member: string;
  members: readonly MembershipMember[];
  organization: string;
  onClose: () => void;
  onDone: (member: MembershipMember) => void;
}): ReactElement {
  const [owner, setOwner] = useState<string | undefined>(member);
  const [typed, setTyped] = useState('');
  const options = members
    .filter(entry => !entry.owner && !entry.off)
    .map(entry => ({ value: entry.id, label: `${entry.name} · ${entry.email}` }));

  return (
    <Dialog
      open
      alert
      onOpenChange={open => (open ? undefined : onClose())}
      title={text.transfer.title}
      content={
        <TransferOwnershipForm
          owner={{
            label: text.transfer.owner,
            value: owner,
            onValueChange: setOwner,
            options,
            help: text.transfer.ownerHelp,
          }}
          confirm={{
            label: text.transfer.confirm,
            value: typed,
            onValueChange: setTyped,
            expected: organization,
          }}
          labels={{ cancel: fields.cancel, submit: text.transfer.submit }}
          onCancel={onClose}
          onSubmit={() => {
            const next = members.find(entry => entry.id === owner);
            if (next) {
              onDone(next);
            }
          }}
        />
      }
    >
      {text.transfer.description}
    </Dialog>
  );
}

export function Members({ state, dialog }: Values): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationMembershipDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const reference = { bySelector: { organizationSlug: organization } };
  const roles = toRoleOptions(data);
  const asked = toMembers(data);
  const scim = state === 'SCIM matches' || state === 'only SCIM matches';
  const viewOnly = state === 'view only' || data?.viewerCanAssignUserRoles === false;
  const owner = data?.viewerCanTransferOwnership === true;
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const [managed, setManaged] = useState<readonly string[]>([]);
  const [onlyMatches, setOnlyMatches] = useState(state === 'only SCIM matches');
  const [search, setSearch] = useState(state === 'nothing matches' ? 'zoe' : '');
  const [retried, setRetried] = useState(false);
  const [open, setOpen] = useState<Open | undefined>(
    dialog === 'none' || dialog === 'invite'
      ? undefined
      : {
          dialog,
          id:
            dialog === 'let SCIM manage'
              ? 'kira'
              : (asked.find(member => !member.scim && !member.owner)?.id ?? ''),
        },
  );
  const [inviting, setInviting] = useState(dialog === 'invite');
  const toasts = useToast();
  const close = () => setOpen(undefined);
  // Says what happened: the title when it went through, or why nectar refused it.
  const done = (title: string, refused?: string) => {
    close();
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });
  };

  const everyone = [
    ...asked.slice(0, 2),
    ...(scim || dialog === 'let SCIM manage' ? matches : []),
    ...asked.slice(2),
  ].filter(member => !removed.includes(member.id));
  const waiting = everyone.filter(member => member.review && !managed.includes(member.id));
  const typed = search.trim().toLowerCase();
  const shown = everyone
    .filter(member => !onlyMatches || waiting.includes(member))
    .filter(member => member.name.toLowerCase().includes(typed) || member.email.includes(typed));

  const rows: MemberEntry[] = shown.map(({ owner: isOwner, roleId: _, ...member }) => {
    const review = managed.includes(member.id) ? undefined : member.review;
    const mine = !member.scim && !isOwner;
    return {
      ...member,
      review,
      actions:
        viewOnly || !mine
          ? undefined
          : [
              ...(review
                ? [
                    {
                      id: 'scim',
                      label: text.menu.letScim,
                      onSelect: () => setOpen({ dialog: 'let SCIM manage', id: member.id }),
                    },
                  ]
                : []),
              {
                id: 'role',
                label: text.menu.changeRole,
                onSelect: () => setOpen({ dialog: 'change role', id: member.id }),
              },
              ...(owner
                ? [
                    {
                      id: 'transfer',
                      label: text.menu.transfer,
                      onSelect: () => setOpen({ dialog: 'transfer ownership', id: member.id }),
                    },
                  ]
                : []),
              {
                id: 'remove',
                label: text.menu.remove,
                tone: 'danger' as const,
                onSelect: () => setOpen({ dialog: 'remove', id: member.id }),
              },
            ],
    };
  });

  const member = everyone.find(entry => entry.id === open?.id);
  const failed = state === 'couldn’t load' && !retried;

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Membership', page: 'Members' }}
      action={
        viewOnly
          ? {
              label: membership.invite,
              disabled: true,
              disabledReason: membership.noPermission,
              onClick: () => {},
            }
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
              lede={viewOnly ? text.ledeViewOnly : text.lede}
            />
          }
        >
          <DataBlock
            variant="tray"
            showHead={false}
            label={membership.atAGlance}
            state={state === 'loading' ? 'loading' : failed ? 'error' : 'populated'}
            skeleton="stat"
            onRetry={() => setRetried(true)}
            labels={dataBlockLabels(membership.atAGlance)}
          >
            <StatGroup items={toMembershipStats(data)} />
          </DataBlock>
          <MembersBlock
            state={state === 'loading' ? 'loading' : failed ? 'error' : 'populated'}
            members={rows}
            count={text.count(rows.length, everyone.length)}
            search={search}
            onSearchChange={setSearch}
            // Figma draws the Filter button and not what it opens.
            filters={{ labels: filterRowLabels, filters: [] }}
            notice={
              waiting.length === 0
                ? undefined
                : onlyMatches
                  ? {
                      message: text.onlyScimNotice(waiting.length),
                      link: { label: text.showAll, onClick: () => setOnlyMatches(false) },
                    }
                  : {
                      message: text.scimNotice(waiting.length),
                      link: { label: text.showOnlyThese, onClick: () => setOnlyMatches(true) },
                    }
            }
            onRetry={() => setRetried(true)}
            labels={membersBlockLabels}
          />
          {member &&
          (open?.dialog === 'change role' || open?.dialog === 'change role, selected resources') ? (
            <RoleDialog
              title={text.changeRole.title(member.name)}
              description={text.changeRole.description(member.email)}
              submit={text.changeRole.submit}
              roles={roles}
              startRole={member.roleId || roles.find(role => role.label === member.role)?.value}
              access={open.dialog === 'change role' ? 'all' : 'selected'}
              onClose={close}
              // Only a role on everything is sent: the access finder picks from drawn places.
              onDone={(_, role, access) =>
                done(
                  text.changeRole.saved(member.name),
                  standIn(member.id) || access === 'selected'
                    ? undefined
                    : send(AssignMemberRoleDocument, {
                        input: {
                          organization: reference,
                          memberRole: { byId: role },
                          member: { byId: member.id },
                          resources: { mode: 'ALL' },
                        },
                      }),
                )
              }
            />
          ) : null}
          {member && open?.dialog === 'remove' ? (
            <ConfirmDialog
              open
              title={text.remove.title(member.name)}
              labels={{ cancel: membership.roleFields.cancel, confirm: text.remove.submit }}
              onCancel={close}
              onConfirm={() => {
                if (standIn(member.id)) {
                  setRemoved(now => [...now, member.id]);
                }
                done(
                  text.remove.done(member.name),
                  standIn(member.id)
                    ? undefined
                    : send(RemoveMemberDocument, {
                        input: { organizationSlug: organization, userId: member.id },
                      }),
                );
              }}
            >
              {text.remove.body(member.email)}
            </ConfirmDialog>
          ) : null}
          {member && open?.dialog === 'let SCIM manage' ? (
            <Dialog
              open
              alert
              onOpenChange={next => (next ? undefined : close())}
              title={text.letScim.title(member.name)}
              content={
                <div className={styles.willSet}>
                  <span className={styles.willSetHead}>{text.letScim.willSet}</span>
                  {text.letScim.facts.map(fact => (
                    <span key={fact} className={styles.willSetFact}>
                      {fact}
                    </span>
                  ))}
                </div>
              }
              actions={[
                { label: fields.cancel, variant: 'secondary', onClick: close },
                {
                  label: text.letScim.submit,
                  variant: 'danger',
                  onClick: () => {
                    if (standIn(member.id)) {
                      setManaged(now => [...now, member.id]);
                    }
                    done(
                      text.letScim.done(member.name),
                      standIn(member.id)
                        ? undefined
                        : send(ConfirmScimManagementDocument, {
                            input: { organization: reference, member: { byId: member.id } },
                          }),
                    );
                  },
                },
              ]}
            >
              {text.letScim.body(member.email, `${member.role} on all resources`)}
            </Dialog>
          ) : null}
          {member && open?.dialog === 'transfer ownership' ? (
            <TransferDialog
              member={member.id}
              members={everyone}
              organization={organization}
              onClose={close}
              onDone={next =>
                done(
                  text.transfer.done(next.name),
                  standIn(next.id)
                    ? undefined
                    : send(RequestOwnershipTransferDocument, {
                        input: { organizationSlug: organization, userId: next.id },
                      }),
                )
              }
            />
          ) : null}
          <InviteSheet
            open={inviting}
            onOpenChange={setInviting}
            roles={roles}
            onSend={(email, role) => {
              const refused = invite(organization, email, role);
              if (refused) {
                return refused;
              }
              setInviting(false);
              toasts.add({ tone: 'success', title: membership.invitations.form.sent(email) });
            }}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org members, on Page / Wide, with nectar's members. A row's "more" button opens
 * its dialogs, and what they change is sent to nectar. The owner can also transfer ownership;
 * `viewAs` shows the page as someone else, and Ines of northwind has SCIM's members to manage.
 */
export const MembersScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <Members key={`${state} ${dialog}`} state={state} dialog={dialog} />
      </ToastProvider>
    </Session>
  ),
});
