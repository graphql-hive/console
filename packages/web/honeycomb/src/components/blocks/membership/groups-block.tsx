import type { ReactElement, ReactNode } from 'react';
import { Button, Icon, Link, SearchField, Tag } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { ControlsRow } from '../../layouts/controls-row/controls-row';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';
import { membershipStyles as styles } from './membership.css';

export type GroupRole = {
  id: string;
  /** The role's name. */
  role: string;
  /** Where it applies: "on 2 projects", "on all resources". */
  scope: string;
};

export type GroupEntry = {
  id: string;
  name: string;
  /** The roles in a line: "Admin on all resources", "2 roles", "No role yet". */
  summary: string;
  members: number;
  roles: readonly GroupRole[];
};

export type GroupsBlockLabels = DataBlockLabels & {
  /** The block's name while there is no count to show: "Groups". */
  title: string;
  searchPlaceholder: string;
  /** Names the search field for assistive technology. */
  search: string;
  clearSearch: string;
  columns: { open: string; group: string; roles: string; members: string };
  addRole: string;
  /** Names a role's pencil and x: `(role, group) => "Change Viewer on api-team"`. */
  editRole: (role: string, group: string) => string;
  removeRole: (role: string, group: string) => string;
  /** When the search finds no group. */
  noMatch: (search: string) => ReactNode;
  /** An organization whose identity provider has sent no groups yet. */
  empty: { title: string; body: ReactNode };
};

export type GroupsBlockProps = DataBlockOptions & {
  /** `empty` is an organization with no synced groups. */
  state?: 'populated' | 'empty' | 'loading' | 'error';
  groups: readonly GroupEntry[];
  /** The block's head: "4 groups". */
  count?: string;
  search: string;
  onSearchChange: (search: string) => void;
  /** The `id` of every group whose roles show under its row. */
  open: readonly string[];
  onOpenChange: (open: string[]) => void;
  /** Leave the three out for a viewer who can't change a group's roles. */
  onAddRole?: (group: GroupEntry) => void;
  onEditRole?: (group: GroupEntry, role: GroupRole) => void;
  onRemoveRole?: (group: GroupEntry, role: GroupRole) => void;
  labels: GroupsBlockLabels;
};

type RolesProps = Pick<GroupsBlockProps, 'onAddRole' | 'onEditRole' | 'onRemoveRole' | 'labels'> & {
  group: GroupEntry;
};

function GroupRoleItem({
  group,
  role,
  onEditRole,
  onRemoveRole,
  labels,
}: Omit<RolesProps, 'onAddRole'> & { role: GroupRole }): ReactElement {
  return (
    <li className={styles.groupRole}>
      <Tag>{role.role}</Tag>
      <span className={styles.groupRoleScope}>{role.scope}</span>
      <span className={styles.groupRoleActions}>
        {onEditRole ? (
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon="pencil-simple"
            label={labels.editRole(role.role, group.name)}
            onClick={() => onEditRole(group, role)}
          />
        ) : null}
        {onRemoveRole ? (
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon="x"
            label={labels.removeRole(role.role, group.name)}
            onClick={() => onRemoveRole(group, role)}
          />
        ) : null}
      </span>
    </li>
  );
}

function GroupRoles({ group, onAddRole, ...rest }: RolesProps): ReactElement {
  return (
    <div className={styles.groupRoles}>
      <ul className={styles.groupRoleList}>
        {group.roles.map(role => (
          <GroupRoleItem key={role.id} group={group} role={role} {...rest} />
        ))}
      </ul>
      {onAddRole ? (
        <div className={styles.groupAdd}>
          <Link kind="add" onClick={() => onAddRole(group)}>
            {rest.labels.addRole}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The groups an identity provider syncs over SCIM. A row opens the roles the group gives its
 * members, where each can be changed, removed or added to.
 */
export function GroupsBlock({
  state = 'populated',
  groups,
  count,
  search,
  onSearchChange,
  open,
  onOpenChange,
  onAddRole,
  onEditRole,
  onRemoveRole,
  labels,
  variant = 'panel',
  ...block
}: GroupsBlockProps): ReactElement {
  const columns: TableColumn<GroupEntry>[] = [
    {
      key: 'open',
      header: labels.columns.open,
      kind: 'custom',
      width: 16,
      render: group => (
        <span className={styles.caret}>
          <Icon name={open.includes(group.id) ? 'caret-down' : 'caret-right'} />
        </span>
      ),
    },
    {
      key: 'group',
      header: labels.columns.group,
      width: 300,
      font: 'interface',
      value: group => group.name,
    },
    {
      key: 'roles',
      header: labels.columns.roles,
      font: 'interface',
      tone: 'secondary',
      value: group => group.summary,
    },
    {
      key: 'members',
      header: labels.columns.members,
      width: 90,
      align: 'end',
      tone: 'secondary',
      value: group => group.members,
    },
  ];

  return (
    <div className={styles.root}>
      {state === 'empty' || state === 'error' ? null : (
        <ControlsRow
          leading={
            <div className={styles.search}>
              <SearchField
                variant="raised"
                placeholder={labels.searchPlaceholder}
                label={labels.search}
                clearLabel={labels.clearSearch}
                value={search}
                onValueChange={onSearchChange}
              />
            </div>
          }
        />
      )}
      <DataBlock
        {...block}
        variant={variant}
        state={state === 'error' ? 'error' : 'populated'}
        label={count && (state === 'populated' || state === 'empty') ? count : labels.title}
        labels={labels}
        message={
          state === 'empty' ? (
            <EmptyState size="block" title={labels.empty.title}>
              {labels.empty.body}
            </EmptyState>
          ) : undefined
        }
      >
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns}
          rows={groups}
          rowKey={group => group.id}
          loading={state === 'loading' ? 4 : undefined}
          empty={{ message: labels.noMatch(search) }}
          rowDetail={group =>
            open.includes(group.id) ? (
              <GroupRoles
                group={group}
                onAddRole={onAddRole}
                onEditRole={onEditRole}
                onRemoveRole={onRemoveRole}
                labels={labels}
              />
            ) : null
          }
          onRowToggle={group =>
            onOpenChange(
              open.includes(group.id) ? open.filter(id => id !== group.id) : [...open, group.id],
            )
          }
        />
      </DataBlock>
    </div>
  );
}
