import { useState, type ReactElement } from 'react';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { Sheet } from '../../../components/floating/sheet/sheet';
import { InviteForm, MemberRoleForm } from '../../../components/forms/role-access/member-role-form';
import { RoleForm, type RoleFormStep } from '../../../components/forms/role-form/role-form';
import { sheetLabels } from '../../../fixtures/labels';
import { membership, roleOptions } from '../../../fixtures/membership';
import { schemaReviewerAllowed } from '../../../fixtures/role-permissions';
import { useRoleAccess, type RoleAccessStart } from '../../../fixtures/use-role-access';
import { useRoleForm } from '../../../fixtures/use-role-form';

// Figma's Membership dialogs on fixture data, for the screens. Not components to ship.

const text = membership.roleFields;
const roleText = membership.roles.form;

type RoleDialogProps = RoleAccessStart & {
  title: string;
  description?: string;
  submit: string;
  onClose: () => void;
  onDone: (role: string) => void;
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
  const picked = roleOptions.find(option => option.value === fields.role.value);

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
          onSubmit={() => onDone(picked?.label ?? '')}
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
  onSent: (email: string) => void;
};

function InviteFields({ onOpenChange, onSent }: Omit<InviteSheetProps, 'open'>): ReactElement {
  const fields = useRoleAccess({ startRole: 'viewer' });
  const [email, setEmail] = useState('');
  const [missing, setMissing] = useState(false);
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
        },
        error: missing ? form.emailMissing : undefined,
      }}
      labels={{ cancel: text.cancel, submit: form.submit }}
      onCancel={() => onOpenChange(false)}
      onSubmit={() => {
        if (email.trim() === '') {
          setMissing(true);
        } else {
          onSent(email.trim());
        }
      }}
    />
  );
}

/** Figma's Invite member sheet, opened by the PageToolbar's action. */
export function InviteSheet({ open, onOpenChange, onSent }: InviteSheetProps): ReactElement {
  const form = membership.invitations.form;
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={form.title}
      description={form.description}
      labels={sheetLabels}
    >
      {open ? <InviteFields onOpenChange={onOpenChange} onSent={onSent} /> : null}
    </Sheet>
  );
}

type RoleSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The role to change. Without one the sheet makes a new role. */
  role?: { name: string; about: string };
  step?: RoleFormStep;
  fails?: boolean;
  onSaved: (message: string) => void;
};

function RoleSteps({ onOpenChange, role, step, fails, onSaved }: RoleSheetProps): ReactElement {
  const wording = role ? roleText.edit : roleText.new;
  const form = useRoleForm(role ? { ...role, allowed: schemaReviewerAllowed, step } : { step }, {
    submit: wording.submit,
    fails,
    onCancel: () => onOpenChange(false),
    onSaved: name => onSaved(wording.saved(name)),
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

type ConfirmProps = {
  title: string;
  body: string;
  submit: string;
  onClose: () => void;
  onConfirm: () => void;
};

/** The four confirmations: Remove member, Delete role, Remove a role, Delete invitation. */
export function ConfirmDialog({
  title,
  body,
  submit,
  onClose,
  onConfirm,
}: ConfirmProps): ReactElement {
  return (
    <Dialog
      open
      alert
      onOpenChange={open => (open ? undefined : onClose())}
      title={title}
      actions={[
        { label: text.cancel, variant: 'secondary', onClick: onClose },
        { label: submit, variant: 'danger', onClick: onConfirm },
      ]}
    >
      {body}
    </Dialog>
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
