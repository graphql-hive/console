import { useState, type ReactElement } from 'react';
import { Dialog, type SelectOption } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { InviteForm, MemberRoleForm } from '../../../components/forms/role-access/member-role-form';
import { RoleForm, type RoleFormStep } from '../../../components/forms/role-form/role-form';
import { sheetLabels } from '../../../fixtures/labels';
import { membership } from '../../../fixtures/membership';
import { useRoleAccess, type RoleAccessStart } from '../../../fixtures/use-role-access';
import { useRoleForm } from '../../../fixtures/use-role-form';

// Figma's Membership dialogs for the screens, on the roles the screen asked nectar for. Not
// components to ship.

const text = membership.roleFields;
const roleText = membership.roles.form;

type RoleDialogProps = RoleAccessStart & {
  roles: readonly SelectOption[];
  title: string;
  description?: string;
  submit: string;
  onClose: () => void;
  /** Given the role's name, its id and where it applies. */
  onDone: (role: string, id: string, access: 'all' | 'selected') => void;
};

/** Change role on a member, and Add or change a role on a group. */
export function RoleDialog({
  title,
  description,
  submit,
  onClose,
  onDone,
  ...start
}: RoleDialogProps): ReactElement {
  const fields = useRoleAccess(start);
  const picked = start.roles.find(option => option.value === fields.role.value);

  return (
    <Dialog
      open
      onOpenChange={open => (open ? undefined : onClose())}
      title={title}
      size={fields.access.value === 'selected' ? 'lg' : 'md'}
      content={
        <MemberRoleForm
          {...fields}
          description={description}
          labels={{ cancel: text.cancel, submit }}
          onCancel={onClose}
          onSubmit={() =>
            picked ? onDone(picked.label, picked.value, fields.access.value) : undefined
          }
        />
      }
    >
      {undefined}
    </Dialog>
  );
}

type InviteSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: readonly SelectOption[];
  /** Sends the invitation. Answers with why the address was refused, if it was. */
  onSend: (email: string, role: string | undefined) => string | void;
};

function InviteFields({
  onOpenChange,
  roles,
  onSend,
}: Omit<InviteSheetProps, 'open'>): ReactElement {
  const fields = useRoleAccess({
    startRole: roles.find(role => role.label === 'Viewer')?.value,
    roles,
  });
  const [email, setEmail] = useState('');
  const [missing, setMissing] = useState(false);
  const [refused, setRefused] = useState<string>();
  const form = membership.invitations.form;

  return (
    <InviteForm
      {...fields}
      email={{
        label: form.email,
        value: email,
        onValueChange: value => {
          setEmail(value);
          setMissing(false);
          setRefused(undefined);
        },
        error: missing ? form.emailMissing : refused,
      }}
      labels={{ cancel: text.cancel, submit: form.submit }}
      onCancel={() => onOpenChange(false)}
      onSubmit={() => {
        if (email.trim() === '') {
          setMissing(true);
        } else {
          setRefused(onSend(email.trim(), fields.role.value) ?? undefined);
        }
      }}
    />
  );
}

/** Figma's Invite member sheet, opened by the PageToolbar's action. */
export function InviteSheet({ open, onOpenChange, roles, onSend }: InviteSheetProps): ReactElement {
  const form = membership.invitations.form;
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={form.title}
      description={form.description}
      labels={sheetLabels}
    >
      {open ? <InviteFields onOpenChange={onOpenChange} roles={roles} onSend={onSend} /> : null}
    </Sheet>
  );
}

type RoleSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The role to change. Without one the sheet makes a new role. */
  role?: { name: string; about: string; allowed: readonly string[] };
  step?: RoleFormStep;
  fails?: boolean;
  /** Saves the role as filled in. Answers with why it wasn't saved, if it wasn't. */
  onSave?: (role: { name: string; about: string; allowed: readonly string[] }) => string | void;
  onSaved: (message: string) => void;
};

function RoleSteps({
  onOpenChange,
  role,
  step,
  fails,
  onSave,
  onSaved,
}: RoleSheetProps): ReactElement {
  const wording = role ? roleText.edit : roleText.new;
  const form = useRoleForm(role ? { ...role, step } : { step }, {
    submit: wording.submit,
    fails,
    onCancel: () => onOpenChange(false),
    onSaved: (name, filled) => {
      const refused = onSave?.({ name, ...filled });
      if (refused) {
        return refused;
      }
      onSaved(wording.saved(name));
    },
  });
  return <RoleForm {...form} />;
}

/** Figma's New role and Edit role: one sheet, three steps. */
export function RoleSheet(props: RoleSheetProps): ReactElement {
  return (
    <Sheet
      fill
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={props.role ? roleText.edit.title(props.role.name) : roleText.new.title}
      description={roleText.description}
      labels={sheetLabels}
    >
      {props.open ? <RoleSteps {...props} /> : null}
    </Sheet>
  );
}

// Figma hides Roles, Groups and Invitations from someone without Manage members and draws no such
// state: a stand-in, since a page is never hidden for a missing permission.
export function MembershipNoAccess({ page }: { page: string }): ReactElement {
  return (
    <NoAccessBlock
      labels={{
        title: page,
        message: `You need the Manage members permission to see ${page.toLowerCase()}. An organization admin can add it to your role.`,
      }}
    />
  );
}
