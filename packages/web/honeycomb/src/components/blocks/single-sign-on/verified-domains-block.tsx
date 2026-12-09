import type { ReactElement, ReactNode } from 'react';
import { Button, SettingRow, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn, type TableStatus } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { singleSignOnStyles as styles } from './single-sign-on.css';

export type VerifiedDomain = {
  id: string;
  /** "example.com". */
  domain: string;
  /** "Verified", "Pending". */
  status: TableStatus;
  /** Manage a verified domain, or Verify a pending one. */
  action?: ButtonAction;
};

export type VerifiedDomainsBlockLabels = {
  /** The block's name: "Verified domains". */
  title: string;
  description: ReactNode;
  columns: { domain: string; status: string; action: string };
  /** "Add domain". */
  add: string;
  /** The switch that makes single sign-on the only way in for these domains. */
  require: { title: string; description: ReactNode };
};

export type VerifiedDomainsBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  domains: readonly VerifiedDomain[];
  onAdd: () => void;
  /** Whether single sign-on is required on verified domains. It takes effect at once. */
  required: boolean;
  onRequiredChange: (required: boolean) => void;
  labels: VerifiedDomainsBlockLabels;
};

function columns(labels: VerifiedDomainsBlockLabels['columns']): TableColumn<VerifiedDomain>[] {
  return [
    { key: 'domain', header: labels.domain, font: 'code', value: row => row.domain },
    { key: 'status', header: labels.status, width: 160, kind: 'status', status: row => row.status },
    { key: 'action', header: labels.action, width: 110, kind: 'action', action: row => row.action },
  ];
}

/**
 * Figma's Verified domains block, on Single sign-on: the email domains the organization has
 * proven it owns, and whether their members must sign in through the provider.
 */
export function VerifiedDomainsBlock({
  domains,
  onAdd,
  required,
  onRequiredChange,
  labels,
  ...style
}: VerifiedDomainsBlockProps): ReactElement {
  return (
    <Block {...style} label={labels.title}>
      <div className={styles.content}>
        <p className={styles.text}>{labels.description}</p>
        {/* Figma draws no list without domains: the table is left out. */}
        {domains.length > 0 ? (
          <Table
            label={labels.title}
            density="comfortable"
            columns={columns(labels.columns)}
            rows={domains}
            rowKey={row => row.id}
          />
        ) : null}
        <span className={styles.start}>
          <Button variant="secondary" size="sm" onClick={onAdd}>
            {labels.add}
          </Button>
        </span>
        <SettingRow
          title={labels.require.title}
          description={labels.require.description}
          checked={required}
          onCheckedChange={onRequiredChange}
        />
      </div>
    </Block>
  );
}
