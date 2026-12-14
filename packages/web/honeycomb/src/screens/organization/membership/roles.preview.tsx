import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { RolesBlock, type RoleEntry } from '../../../components/blocks/membership/roles-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import { RoleForm, type RoleFormStep } from '../../../components/forms/role-form/role-form';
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

export function Roles({ state, dialog, step, saveFails }: Values): ReactElement {
  const [deleted, setDeleted] = useState<readonly string[]>([]);
  const [retried, setRetried] = useState(false);
  const [open, setOpen] = useState<{ dialog: DialogName; id: string } | undefined>(
    dialog === 'none'
      ? undefined
      : { dialog, id: dialog === 'delete' ? 'release-manager' : 'schema-reviewer' },
  );
  // The step control only places the sheet it opens with.
  const [startStep, setStartStep] = useState<RoleFormStep | undefined>(step);
  const toasts = useToast();
  const close = () => setOpen(undefined);

  const roles: RoleEntry[] = membershipRoles
    .filter(role => !deleted.includes(role.id))
    .map(role => {
      const system = role.tags?.includes('System') ?? false;
      const blocked = system
        ? text.system
        : role.members > 0
          ? text.hasMembers(role.members)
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
          <RoleSheet
            open={
              open?.dialog === 'new role' || (open?.dialog === 'edit role' && role !== undefined)
            }
            onOpenChange={next => (next ? undefined : close())}
            role={
              open?.dialog === 'edit role' && role
                ? { name: role.name, about: `${role.description}.` }
                : undefined
            }
            step={startStep}
            fails={saveFails}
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
                setDeleted(now => [...now, role.id]);
                close();
                toasts.add({ tone: 'success', title: text.delete.done(role.name) });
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
 * Figma's Screen / Org roles, on Page / Wide. A row's "more" button holds View, Edit and Delete,
 * and New role and Edit open the Role creation flow's three-step sheet; `step` places it.
 */
export const RolesScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    step: { type: 'radio', options: steps, default: 'details' },
    saveFails: { type: 'boolean', default: false },
  }),
  render: values => (
    <ToastProvider labels={toastLabels}>
      <Roles key={`${values.state} ${values.dialog} ${values.step}`} {...values} />
    </ToastProvider>
  ),
});
