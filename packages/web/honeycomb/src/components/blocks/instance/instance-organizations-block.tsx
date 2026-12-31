import type { ReactElement, ReactNode } from 'react';
import { Table, type TableColumn, type TableProps } from '../../data/table/table';
import {
  DataBlock,
  type DataBlockLabels,
  type DataBlockOptions,
  type DataBlockState,
} from '../block/data-block';
import { instanceStyles } from './instance.css';

/** The counts, already formatted: "4,210", "31.2K". */
export type InstanceOrganization = {
  id: string;
  name: string;
  /** The owner's email. */
  owner: string;
  users: string;
  projects: string;
  targets: string;
  schemaPushes: string;
  persistedOperations: string;
  collectedOperations: string;
};

export type InstanceOrganizationsBlockLabels = DataBlockLabels & {
  /** The block's name: "Organizations". */
  title: string;
  /** The table's headings. */
  columns: Record<keyof InstanceOrganization, string>;
  /** What the table says with no rows: "No organizations match the filters." */
  none: string;
  /** Names an ID's button: `name => "Copy the ID of acme"`. */
  copyId: (name: string) => string;
};

export type InstanceOrganizationsBlockProps = DataBlockOptions &
  Pick<TableProps<InstanceOrganization>, 'sort' | 'onSortChange'> & {
    state?: DataBlockState;
    /** The organizations to list, already filtered and sorted. */
    organizations: readonly InstanceOrganization[];
    /** How many organizations match in all, at the end of the head: "312". */
    total?: ReactNode;
    /** Put the organization's whole ID on the clipboard. */
    onCopyId: (organization: InstanceOrganization) => void;
    /** Under the rows: "Showing 20 of 312" and Show more. */
    tableFooter?: TableProps<InstanceOrganization>['footer'];
    labels: InstanceOrganizationsBlockLabels;
  };

// As many characters as tell two organizations apart at a glance.
const ID_START = 8;

const COUNTS = [
  ['users', 70],
  ['projects', 80],
  ['targets', 80],
  ['schemaPushes', 120],
  ['persistedOperations', 120],
  ['collectedOperations', 120],
] as const;

type IdProps = {
  organization: InstanceOrganization;
  label: string;
  onCopy: (organization: InstanceOrganization) => void;
};

function InstanceOrganizationsBlockId({ organization, label, onCopy }: IdProps): ReactElement {
  return (
    <button
      type="button"
      className={instanceStyles.id}
      aria-label={label}
      title={organization.id}
      onClick={() => onCopy(organization)}
    >
      {organization.id.slice(0, ID_START)}…
    </button>
  );
}

/**
 * Figma's Block / Organizations on Manage instance: every organization with its counts. The
 * headings of the name and the counts sort, and the host does the sorting.
 */
export function InstanceOrganizationsBlock({
  state = 'populated',
  organizations,
  total,
  sort,
  onSortChange,
  onCopyId,
  tableFooter,
  labels,
  variant = 'panel',
  ...options
}: InstanceOrganizationsBlockProps): ReactElement {
  const columns: TableColumn<InstanceOrganization>[] = [
    {
      key: 'name',
      header: labels.columns.name,
      font: 'interface',
      sortable: true,
      value: row => row.name,
    },
    {
      key: 'id',
      header: labels.columns.id,
      width: 110,
      kind: 'custom',
      render: row => (
        <InstanceOrganizationsBlockId
          organization={row}
          label={labels.copyId(row.name)}
          onCopy={onCopyId}
        />
      ),
    },
    {
      key: 'owner',
      header: labels.columns.owner,
      width: 210,
      font: 'interface',
      tone: 'secondary',
      value: row => row.owner,
    },
    ...COUNTS.map(
      ([key, width]): TableColumn<InstanceOrganization> => ({
        key,
        header: labels.columns[key],
        width,
        align: 'end',
        font: 'code',
        // The column the page leads with reads strongest.
        tone: key === 'collectedOperations' ? 'primary' : 'secondary',
        sortable: true,
        value: row => row[key],
      }),
    ),
  ];

  return (
    <DataBlock
      {...options}
      variant={variant}
      label={labels.title}
      meta={state === 'populated' ? total : undefined}
      state={state}
      labels={labels}
    >
      <Table
        label={labels.title}
        density="comfortable"
        columns={columns}
        rows={organizations}
        rowKey={row => row.id}
        sort={sort}
        onSortChange={onSortChange}
        empty={{ message: labels.none }}
        footer={tableFooter}
      />
    </DataBlock>
  );
}
