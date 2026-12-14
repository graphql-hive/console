import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import {
  GroupsBlock,
  type GroupEntry,
  type GroupRole,
} from '../../../components/blocks/membership/groups-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { groupsBlockLabels, membership, membershipGroups } from '../../../fixtures/membership';
import { FixtureShell } from '../../fixture-shell';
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
  | { dialog: 'edit' | 'remove'; group: GroupEntry; role: GroupRole };

const summary = (roles: readonly GroupRole[]) =>
  roles.length === 0
    ? 'No role yet'
    : roles.length === 1
      ? `${roles[0]!.role} ${roles[0]!.scope}`
      : `${roles.length} roles`;

export function Groups({ state, dialog }: Values): ReactElement {
  const [groups, setGroups] = useState(membershipGroups);
  const [search, setSearch] = useState('');
  const [retried, setRetried] = useState(false);
  const [shown, setShown] = useState<readonly string[]>(
    state === 'group open' || dialog !== 'none' ? ['api-team'] : [],
  );
  const apiTeam = membershipGroups[1]!;
  const [open, setOpen] = useState<Open | undefined>(
    dialog === 'add a role'
      ? { dialog: 'add', group: apiTeam }
      : dialog === 'remove a role'
        ? { dialog: 'remove', group: apiTeam, role: apiTeam.roles[0]! }
        : undefined,
  );
  const toasts = useToast();
  const close = () => setOpen(undefined);
  const setRoles = (id: string, change: (roles: readonly GroupRole[]) => GroupRole[]) =>
    setGroups(now =>
      now.map(group => {
        if (group.id !== id) {
          return group;
        }
        const roles = change(group.roles);
        return { ...group, roles, summary: summary(roles) };
      }),
    );
  const matches = groups.filter(group => group.name.includes(search.trim().toLowerCase()));
  const none = state === 'none synced';

  return (
    <FixtureShell scope="organization" startOn={{ section: 'Membership', page: 'Groups' }}>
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
              onEditRole={(group, role) => setOpen({ dialog: 'edit', group, role })}
              onRemoveRole={(group, role) => setOpen({ dialog: 'remove', group, role })}
              onRetry={() => setRetried(true)}
              labels={groupsBlockLabels}
            />
          )}
          {open?.dialog === 'add' ? (
            <RoleDialog
              title={text.addRole.title(open.group.name)}
              description={text.addRole.description(open.group.name)}
              submit={text.addRole.submit}
              startRole="viewer"
              onClose={close}
              onDone={role => {
                setRoles(open.group.id, roles => [
                  ...roles.filter(other => other.role !== role),
                  { id: role, role, scope: 'on all resources' },
                ]);
                close();
                toasts.add({ tone: 'success', title: text.addRole.done(role, open.group.name) });
              }}
            />
          ) : null}
          {open?.dialog === 'edit' ? (
            <RoleDialog
              title={text.editRole.title(open.role.role, open.group.name)}
              submit={text.editRole.submit}
              startRole={open.role.id}
              access={open.role.scope === 'on all resources' ? 'all' : 'selected'}
              onClose={close}
              onDone={close}
            />
          ) : null}
          {open?.dialog === 'remove' ? (
            <ConfirmDialog
              open
              title={text.removeRole.title(open.role.role, open.group.name)}
              labels={{ cancel: membership.roleFields.cancel, confirm: text.removeRole.submit }}
              onCancel={close}
              onConfirm={() => {
                setRoles(open.group.id, roles => roles.filter(role => role.id !== open.role.id));
                close();
                toasts.add({
                  tone: 'success',
                  title: text.removeRole.done(open.role.role, open.group.name),
                });
              }}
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
 * Figma's Screen / Org groups, on Page / Wide. A row opens the group's roles, where each can be
 * changed or removed and another added.
 */
export const GroupsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Groups key={`${values.state} ${values.dialog}`} {...values} />
    </ToastProvider>
  ),
});
