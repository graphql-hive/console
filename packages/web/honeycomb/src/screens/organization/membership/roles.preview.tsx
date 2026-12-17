import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { RolesBlock, type RoleEntry } from '../../../components/blocks/membership/roles-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import {
  RoleForm,
  type RoleFormStep,
  type RolePermissionGroup,
} from '../../../components/forms/role-form/role-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { membership, rolesBlockLabels } from '../../../fixtures/membership';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  CreateRoleDocument,
  DeleteRoleDocument,
  OrganizationMembershipDocument,
  toRoles,
  UpdateRoleDocument,
  type MembershipRole,
} from '../../../fixtures/queries/membership';
import { permissionGroups } from '../../../fixtures/role-permissions';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { MembershipNoAccess, RoleSheet } from './membership-state';

export const nav: NavPath = 'Screens/Organization/Membership/Roles';

const states = ['default', 'loading', 'couldn’t load', 'no access'] as const;
const dialogs = ['none', 'view', 'delete', 'new role', 'edit role'] as const;
const steps = ['details', 'permissions', 'review'] as const;

type DialogName = (typeof dialogs)[number];
type Values = {
  state: (typeof states)[number];
  dialog: DialogName;
  step: RoleFormStep;
  saveFails: boolean;
};

const text = membership.roles;

// What a role allows, in the groups and wording the role form has.
const allowedBy = (role: MembershipRole): RolePermissionGroup[] =>
  permissionGroups.flatMap(group => {
    const permissions = group.permissions
      .filter(entry => role.permissions.includes(entry.id))
      .map(entry => ({
        id: entry.id,
        title: entry.title,
        description: entry.description,
        allowed: true,
      }));
    return permissions.length > 0 ? [{ id: group.id, title: group.title, permissions }] : [];
  });

function ViewDialog({
  role,
  onClose,
}: {
  role: MembershipRole;
  onClose: () => void;
}): ReactElement {
  const groups = allowedBy(role);
  const [open, setOpen] = useState<readonly string[]>(groups.map(group => group.id));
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
            groups,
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

export function Roles({ state, dialog, step, saveFails }: Values): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const data = useAnswer(OrganizationMembershipDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  const asked = toRoles(data);
  const noAccess = state === 'no access' || data?.viewerCanManageRoles === false;
  const [retried, setRetried] = useState(false);
  // The dialogs open on a role of the organization's own: one nobody has for Delete.
  const [open, setOpen] = useState<{ dialog: DialogName; id: string } | undefined>(() => {
    const own = asked.filter(role => !role.system);
    const picked = dialog === 'delete' ? own.find(role => role.members === 0) : own[0];
    return dialog === 'none' ? undefined : { dialog, id: picked?.id ?? '' };
  });
  // The step control only places the sheet it opens with.
  const [startStep, setStartStep] = useState<RoleFormStep | undefined>(step);
  const toasts = useToast();
  const close = () => setOpen(undefined);

  const roles: (RoleEntry & { from: MembershipRole })[] = asked.map(role => {
    const { system } = role;
    const blocked = system
      ? text.system
      : role.members > 0
        ? text.hasMembers(role.members)
        : undefined;
    return {
      id: role.id,
      name: role.name,
      tags: role.tags,
      description: role.description,
      members: role.members,
      from: role,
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
          subtitle: system ? text.system : undefined,
          onSelect: () => {
            setStartStep(undefined);
            setOpen({ dialog: 'edit role', id: role.id });
          },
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
  const role = roles.find(entry => entry.id === open?.id)?.from;

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Membership', page: 'Roles' }}
      action={
        noAccess
          ? undefined
          : {
              label: membership.newRole,
              onClick: () => {
                setStartStep(undefined);
                setOpen({ dialog: 'new role', id: '' });
              },
            }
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
          {noAccess ? (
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
          <RoleSheet
            open={
              open?.dialog === 'new role' || (open?.dialog === 'edit role' && role !== undefined)
            }
            onOpenChange={next => (next ? undefined : close())}
            role={
              open?.dialog === 'edit role' && role
                ? { name: role.name, about: `${role.description}.`, allowed: role.permissions }
                : undefined
            }
            step={startStep}
            fails={saveFails}
            onSave={filled =>
              open?.dialog === 'edit role' && role
                ? send(UpdateRoleDocument, {
                    input: {
                      memberRole: { byId: role.id },
                      name: filled.name,
                      description: filled.about,
                      selectedPermissions: [...filled.allowed],
                    },
                  })
                : send(CreateRoleDocument, {
                    input: {
                      organization: { bySelector: { organizationSlug: organization } },
                      name: filled.name,
                      description: filled.about,
                      selectedPermissions: [...filled.allowed],
                    },
                  })
            }
            onSaved={message => {
              close();
              toasts.add({ tone: 'success', title: message });
            }}
          />
          {role && open?.dialog === 'delete' ? (
            <ConfirmDialog
              open
              title={text.delete.title(role.name)}
              labels={{ cancel: membership.roleFields.cancel, confirm: text.delete.submit }}
              onCancel={close}
              onConfirm={() => {
                const refused = send(DeleteRoleDocument, {
                  input: { memberRole: { byId: role.id } },
                });
                close();
                toasts.add(
                  refused
                    ? { tone: 'danger', title: refused }
                    : { tone: 'success', title: text.delete.done(role.name) },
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
 * Figma's Screen / Org roles, on Page / Wide, with nectar's roles. A row's "more" button holds
 * View, Edit and Delete, and New role and Edit open the Role creation flow's three-step sheet;
 * `step` places it. A saved or deleted role is sent to nectar, which checks its name as the API does.
 */
export const RolesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    step: { type: 'radio', options: steps, default: 'details' },
    saveFails: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <Roles key={`${values.state} ${values.dialog} ${values.step}`} {...values} />
      </ToastProvider>
    </Session>
  ),
});
