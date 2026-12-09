import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { RolesBlock, type RoleEntry } from '../../../components/blocks/membership/roles-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { RoleForm } from '../../../components/forms/role-form/role-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import {
  membership,
  membershipRoles,
  rolesBlockLabels,
  schemaReviewerPermissions,
} from '../../../fixtures/membership';
import { FixtureShell } from '../../fixture-shell';
import { ConfirmDialog, MembershipNoAccess } from './membership-state';

export const nav: NavPath = 'Screens/Organization/Roles';

const states = ['default', 'loading', 'couldn’t load', 'no access'] as const;
const dialogs = ['none', 'view', 'delete'] as const;

type Values = { state: (typeof states)[number]; dialog: (typeof dialogs)[number] };

const text = membership.roles;

function ViewDialog({ role, onClose }: { role: RoleEntry; onClose: () => void }): ReactElement {
  const [open, setOpen] = useState<readonly string[]>(
    schemaReviewerPermissions.map(group => group.id),
  );
  return (
    <Dialog
      open
      size="md"
      onOpenChange={next => (next ? undefined : onClose())}
      title={role.name}
      content={
        <RoleForm
          mode="view"
          permissions={{
            label: text.view.permissions,
            groups: schemaReviewerPermissions,
            open,
            onOpenChange: setOpen,
            help: text.view.help,
          }}
          labels={{ close: text.view.close }}
          onClose={onClose}
        />
      }
    >
      {text.view.description(`${role.description}.`, role.members)}
    </Dialog>
  );
}

function Roles({ state, dialog }: Values): ReactElement {
  const [deleted, setDeleted] = useState<readonly string[]>([]);
  const [retried, setRetried] = useState(false);
  const [open, setOpen] = useState<{ dialog: 'view' | 'delete'; id: string } | undefined>(
    dialog === 'none'
      ? undefined
      : { dialog, id: dialog === 'view' ? 'schema-reviewer' : 'release-manager' },
  );
  const toasts = useToast();
  const close = () => setOpen(undefined);

  const roles: RoleEntry[] = membershipRoles
    .filter(role => !deleted.includes(role.id))
    .map(role => {
      const system = role.tags?.includes('System') ?? false;
      // Figma says why in a tip beside the row. The Menu has no such tip yet, so the reason is
      // the row's second line: a stand-in.
      const blocked = system
        ? text.system(role.name)
        : role.members > 0
          ? text.hasMembers(role.name, role.members)
          : undefined;
      return {
        ...role,
        actions: [
          {
            id: 'view',
            label: text.menu.view,
            onSelect: () => setOpen({ dialog: 'view', id: role.id }),
          },
          {
            id: 'edit',
            label: text.menu.edit,
            disabled: system,
            // Edit role is the Role creation flow's sheet.
            onSelect: () => toasts.add({ title: `${text.menu.edit} ${role.name}` }),
          },
          {
            id: 'delete',
            label: text.menu.delete,
            tone: 'danger' as const,
            disabled: blocked !== undefined,
            subtitle: blocked,
            onSelect: () => setOpen({ dialog: 'delete', id: role.id }),
          },
        ],
      };
    });
  const role = roles.find(entry => entry.id === open?.id);

  return (
    <FixtureShell
      scope="organization"
      startOn={{ section: 'Membership', page: 'Roles' }}
      action={
        state === 'no access'
          ? undefined
          : {
              label: membership.newRole,
              // New role is the Role creation flow's sheet.
              onClick: () => toasts.add({ title: membership.newRole }),
            }
      }
    >
      {chrome => (
        <PageWide
          {...chrome}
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
            <RolesBlock
              // Figma draws neither loading nor couldn't load for Roles: stand-ins.
              state={
                state === 'loading'
                  ? 'loading'
                  : state === 'couldn’t load' && !retried
                    ? 'error'
                    : 'populated'
              }
              roles={roles}
              count={text.count(roles.length)}
              onRetry={() => setRetried(true)}
              labels={rolesBlockLabels}
            />
          )}
          {role && open?.dialog === 'view' ? <ViewDialog role={role} onClose={close} /> : null}
          {role && open?.dialog === 'delete' ? (
            <ConfirmDialog
              title={text.delete.title(role.name)}
              body={text.delete.body}
              submit={text.delete.submit}
              onClose={close}
              onConfirm={() => {
                setDeleted(now => [...now, role.id]);
                close();
                toasts.add({ tone: 'success', title: text.delete.done(role.name) });
              }}
            />
          ) : null}
        </PageWide>
      )}
    </FixtureShell>
  );
}

/** Figma's Screen / Org roles, on Page / Wide. A row's "more" button holds View, Edit and Delete. */
export const RolesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Roles key={`${values.state} ${values.dialog}`} {...values} />
    </ToastProvider>
  ),
});
