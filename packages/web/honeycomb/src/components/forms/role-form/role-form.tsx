import type { ReactElement, ReactNode } from 'react';
import { Accordion, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { Form } from '../form/form';

export type RolePermission = {
  id: string;
  /** "View members". */
  title: string;
  /** What it lets a member do, and what it needs first. */
  description?: ReactNode;
  allowed: boolean;
};

export type RolePermissionGroup = {
  id: string;
  /** What the permissions are about: "Members", "Schema Checks". */
  title: string;
  /** Quiet text at the end of the head: "1 allowed", "1 of 2 allowed". */
  meta?: ReactNode;
  permissions: readonly RolePermission[];
};

export type RoleFormProps = {
  /** `view` lists what a role allows and changes nothing. New and edit are the Role creation flow's. */
  mode: 'view';
  /** Leave both out where the dialog around the form already says them. */
  title?: ReactNode;
  description?: ReactNode;
  permissions: {
    label: string;
    groups: readonly RolePermissionGroup[];
    /** The `id` of every open group. */
    open: readonly string[];
    onOpenChange: (open: string[]) => void;
    help?: ReactNode;
  };
  labels: { close: string };
  onClose: () => void;
};

const noop = () => {};

function RoleFormPermission({ title, description, allowed }: RolePermission): ReactElement {
  return (
    <SettingRow
      title={title}
      description={description}
      checked={allowed}
      onCheckedChange={noop}
      disabled
    />
  );
}

/** A role's permissions, a group per kind of thing they are about. */
export function RoleForm({
  title,
  description,
  permissions,
  labels,
  onClose,
}: RoleFormProps): ReactElement {
  return (
    <Form
      title={title}
      description={description}
      onSubmit={onClose}
      actions={[{ label: labels.close, variant: 'secondary', onClick: onClose }]}
    >
      <Field label={permissions.label} help={permissions.help}>
        <Accordion
          value={permissions.open}
          onValueChange={permissions.onOpenChange}
          items={permissions.groups.map(group => ({
            value: group.id,
            title: group.title,
            meta: group.meta,
            content: group.permissions.map(permission => (
              <RoleFormPermission key={permission.id} {...permission} />
            )),
          }))}
        />
      </Field>
    </Form>
  );
}
