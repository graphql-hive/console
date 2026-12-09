import type { ReactElement, ReactNode } from 'react';
import { Tag, type MenuItems } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';
import { membershipStyles as styles } from './membership.css';

export type RoleEntry = {
  id: string;
  name: string;
  /** What marks the role, after its name: "System", "SSO default". */
  tags?: readonly string[];
  description?: ReactNode;
  /** How many members have it. */
  members: number;
  /** View, Edit and Delete, behind the row's "more" button. */
  actions?: MenuItems;
};

export type RolesBlockLabels = DataBlockLabels & {
  /** The block's name while there is no count to show: "Roles". */
  title: string;
  columns: { role: string; description: string; members: string; actions: string };
  /** Names a row's "more" button: `name => "Actions for Viewer"`. */
  actionsFor: (name: string) => string;
};

export type RolesBlockProps = DataBlockOptions & {
  state?: 'populated' | 'loading' | 'error';
  roles: readonly RoleEntry[];
  /** The block's head: "5 roles". */
  count?: string;
  labels: RolesBlockLabels;
};

function RoleName({ role }: { role: RoleEntry }): ReactElement {
  return (
    <span className={styles.nameCell}>
      <span className={styles.name.default}>{role.name}</span>
      {role.tags?.map(tag => <Tag key={tag}>{tag}</Tag>)}
    </span>
  );
}

/** The roles a member, a group or an invitation can be given, and how many members have each. */
export function RolesBlock({
  state = 'populated',
  roles,
  count,
  labels,
  variant = 'panel',
  ...block
}: RolesBlockProps): ReactElement {
  const columns: TableColumn<RoleEntry>[] = [
    {
      key: 'role',
      header: labels.columns.role,
      kind: 'custom',
      width: 300,
      render: role => <RoleName role={role} />,
    },
    {
      key: 'description',
      header: labels.columns.description,
      font: 'interface',
      tone: 'secondary',
      value: role => role.description,
    },
    {
      key: 'members',
      header: labels.columns.members,
      width: 90,
      align: 'end',
      tone: 'secondary',
      value: role => role.members,
    },
    {
      key: 'actions',
      header: labels.columns.actions,
      kind: 'action',
      width: 28,
      menu: { label: role => labels.actionsFor(role.name), items: role => role.actions ?? [] },
    },
  ];

  return (
    <DataBlock
      {...block}
      variant={variant}
      state={state === 'error' ? 'error' : 'populated'}
      label={state === 'populated' && count ? count : labels.title}
      labels={labels}
    >
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns}
        rows={roles}
        rowKey={role => role.id}
        loading={state === 'loading' ? 5 : undefined}
      />
    </DataBlock>
  );
}
