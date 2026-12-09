import type { ReactElement, ReactNode } from 'react';
import { Accordion, SettingRow } from '@graphql-hive/honeycomb-primitives';
import { Field } from '../field/field';
import { roleFormStyles as styles } from './role-form.css';

export type RolePermission = {
  id: string;
  /** "View members". */
  title: string;
  /** What it lets a member do. */
  description?: ReactNode;
  allowed: boolean;
  /** It can't be changed here: one the viewer's own role can't give, or one that needs another first. */
  disabled?: boolean;
  /** Why it is off, under the description: "Needs View members". */
  reason?: ReactNode;
};

export type RolePermissionGroup = {
  id: string;
  /** What the permissions are about: "Members", "Schema Checks". */
  title: string;
  /** Quiet text at the end of the head: "1 allowed", "1 of 2 allowed". */
  meta?: ReactNode;
  permissions: readonly RolePermission[];
};

export type PermissionsFieldProps = {
  label: string;
  groups: readonly RolePermissionGroup[];
  /** The `id` of every open group. */
  open: readonly string[];
  onOpenChange: (open: string[]) => void;
  help?: ReactNode;
  /** Without it every permission is read only. */
  onPermissionChange?: (id: string, allowed: boolean) => void;
};

const noop = () => {};

type PermissionsFieldItemProps = RolePermission & {
  onChange?: (id: string, allowed: boolean) => void;
};

function PermissionsFieldItem({
  id,
  title,
  description,
  allowed,
  disabled,
  reason,
  onChange,
}: PermissionsFieldItemProps): ReactElement {
  return (
    <SettingRow
      title={title}
      description={
        reason ? (
          <>
            {description}
            <span className={styles.reason}>{reason}</span>
          </>
        ) : (
          description
        )
      }
      checked={allowed}
      onCheckedChange={onChange ? next => onChange(id, next) : noop}
      disabled={disabled || !onChange}
    />
  );
}

/** Permissions as a field: a group per kind of thing they are about, each a switch. */
export function PermissionsField({
  label,
  groups,
  open,
  onOpenChange,
  help,
  onPermissionChange,
}: PermissionsFieldProps): ReactElement {
  return (
    <Field label={label} help={help}>
      <Accordion
        value={open}
        onValueChange={onOpenChange}
        items={groups.map(group => ({
          value: group.id,
          title: group.title,
          meta: group.meta,
          content: group.permissions.map(permission => (
            <PermissionsFieldItem
              key={permission.id}
              {...permission}
              onChange={onPermissionChange}
            />
          )),
        }))}
      />
    </Field>
  );
}
