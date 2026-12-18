import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { GroupsBlock, type GroupEntry } from '../../../components/blocks/membership/groups-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { groupsBlockLabels, membership } from '../../../fixtures/membership';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  AddGroupRoleDocument,
  OrganizationMembershipDocument,
  RemoveGroupRoleDocument,
  toGroups,
  toRoleOptions,
  UpdateGroupRoleDocument,
  type MembershipGroupRole,
} from '../../../fixtures/queries/membership';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { MembershipNoAccess, RoleDialog } from './membership-state';

export const nav: NavPath = 'Screens/Organization/Membership/Groups';

const states = [
  'default',
  'group open',
  'none synced',
  'loading',
  'couldn’t load',
  'no access',
] as const;
const dialogs = ['none', 'add a role', 'remove a role'] as const;

type Values = { state: (typeof states)[number]; dialog: (typeof dialogs)[number] };

const text = membership.groups;

type Open =
  | { dialog: 'add'; group: GroupEntry }
  | { dialog: 'edit' | 'remove'; group: GroupEntry; role: MembershipGroupRole };

function Groups({ state, dialog }: Values): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationMembershipDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const groups = toGroups(data);
  const roles = toRoleOptions(data);
  const noAccess = state === 'no access' || data?.viewerCanManageRoles === false;
  const [search, setSearch] = useState('');
  const [retried, setRetried] = useState(false);
  // The states and dialogs open on a group that has a role.
  const first = groups.find(group => group.roles.length > 0);
  const shownFirst = (): readonly string[] =>
    first && (state === 'group open' || dialog !== 'none') ? [first.id] : [];
  const openFirst = (): Open | undefined =>
    !first
      ? undefined
      : dialog === 'add a role'
        ? { dialog: 'add', group: first }
        : dialog === 'remove a role'
          ? { dialog: 'remove', group: first, role: first.roles[0]! }
          : undefined;
  const [shown, setShown] = useState(shownFirst);
  const [open, setOpen] = useState(openFirst);
  // View as takes effect after the first render, so the scene opens again in the organization it lands in.
  const [seeded, setSeeded] = useState(organization);
  if (seeded !== organization) {
    setSeeded(organization);
    setShown(shownFirst());
    setOpen(openFirst());
  }
  const toasts = useToast();
  const close = () => setOpen(undefined);
  // Says what happened: the title when it went through, or why nectar refused it.
  const done = (title: string, refused?: string) => {
    close();
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });
  };
  const everywhere = { mode: 'ALL' as const };
  const typed = search.trim().toLowerCase();
  const matches = groups.filter(group => group.name.toLowerCase().includes(typed));
  // An organization without SCIM has no groups, which is the state Figma draws as none synced.
  const none = state === 'none synced' || groups.length === 0;

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Membership', page: 'Groups' }}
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
            <GroupsBlock
              // Figma draws neither loading nor couldn't load for Groups: stand-ins.
              state={
                none
                  ? 'empty'
                  : state === 'loading'
                    ? 'loading'
                    : state === 'couldn’t load' && !retried
                      ? 'error'
                      : 'populated'
              }
              groups={none ? [] : matches}
              count={text.count(none ? 0 : matches.length)}
              search={search}
              onSearchChange={setSearch}
              open={shown}
              onOpenChange={setShown}
              onAddRole={group => setOpen({ dialog: 'add', group })}
              onEditRole={(group, role) =>
                setOpen({ dialog: 'edit', group, role: role as MembershipGroupRole })
              }
              onRemoveRole={(group, role) =>
                setOpen({ dialog: 'remove', group, role: role as MembershipGroupRole })
              }
              onRetry={() => setRetried(true)}
              labels={groupsBlockLabels}
            />
          )}
          {open?.dialog === 'add' ? (
            <RoleDialog
              title={text.addRole.title(open.group.name)}
              description={text.addRole.description(open.group.name)}
              submit={text.addRole.submit}
              roles={roles}
              startRole={roles.find(role => role.label === 'Viewer')?.value}
              onClose={close}
              // A role is added on everything: the access finder picks from drawn places.
              onDone={(role, id) =>
                done(
                  text.addRole.done(role, open.group.name),
                  send(AddGroupRoleDocument, {
                    input: { groupId: open.group.id, roleId: id, assignedResources: everywhere },
                  }),
                )
              }
            />
          ) : null}
          {open?.dialog === 'edit' ? (
            <RoleDialog
              title={text.editRole.title(open.role.role, open.group.name)}
              submit={text.editRole.submit}
              roles={roles}
              startRole={open.role.roleId}
              access={open.role.scope === 'on all resources' ? 'all' : 'selected'}
              onClose={close}
              onDone={(_, id, access) => {
                const refused = send(UpdateGroupRoleDocument, {
                  input: {
                    groupMappingId: open.role.id,
                    roleId: id,
                    assignedResources: access === 'all' ? everywhere : undefined,
                  },
                });
                close();
                if (refused) {
                  toasts.add({ tone: 'danger', title: refused });
                }
              }}
            />
          ) : null}
          {open?.dialog === 'remove' ? (
            <ConfirmDialog
              open
              title={text.removeRole.title(open.role.role, open.group.name)}
              labels={{ cancel: membership.roleFields.cancel, confirm: text.removeRole.submit }}
              onCancel={close}
              onConfirm={() =>
                done(
                  text.removeRole.done(open.role.role, open.group.name),
                  send(RemoveGroupRoleDocument, { input: { groupMappingId: open.role.id } }),
                )
              }
            >
              {text.removeRole.body(open.group.name, open.role.scope)}
            </ConfirmDialog>
          ) : null}
        </PageWide>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org groups, on Page / Wide, with nectar's groups. A row opens the group's
 * roles, where each can be changed or removed and another added, all sent to nectar. Only
 * northwind syncs groups: view as Ines, its owner, to see them. acme has none.
 */
export const GroupsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <ToastProvider labels={toastLabels}>
        <Groups key={`${state} ${dialog} ${session.viewAs}`} state={state} dialog={dialog} />
      </ToastProvider>
    </Session>
  ),
});
