import type { ReactElement, ReactNode } from 'react';
import {
  Input,
  Link,
  SettingRow,
  Status,
  type LinkAction,
  type StatusProps,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { Field } from '../../forms/field/field';
import { Block, type BlockProps } from '../block/block';
import { singleSignOnStyles as styles } from './single-sign-on.css';

export type ScimDecision = {
  id: string;
  /** What the identity provider decides: "Who has an account". */
  what: string;
  /** How that stands: "Synced, 42 users". */
  now: ReactNode;
};

export type ScimBlockLabels = {
  /** The block's name: "Provisioning with SCIM". */
  title: string;
  description: ReactNode;
  /** Names the address field: "SCIM base URL". */
  baseUrl: string;
  /** The switch that shuts out accounts the provider has not provisioned. */
  require: { title: string; description: ReactNode };
  columns: { what: string; now: string };
};

export type ScimBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** Where things stand: "Receiving from acme.okta.com". */
  status?: { tone: NonNullable<StatusProps['tone']>; label: string };
  /** The address to give the identity provider. */
  baseUrl: string;
  /** Whether only provisioned accounts can open the organization. It takes effect at once. */
  required: boolean;
  onRequiredChange: (required: boolean) => void;
  decisions: readonly ScimDecision[];
  /** Where the provisioned groups are, such as Membership, Groups. */
  link?: LinkAction;
  labels: ScimBlockLabels;
};

function columns(labels: ScimBlockLabels['columns']): TableColumn<ScimDecision>[] {
  return [
    { key: 'what', header: labels.what, font: 'interface', value: row => row.what },
    {
      key: 'now',
      header: labels.now,
      width: 260,
      font: 'interface',
      tone: 'secondary',
      value: row => row.now,
    },
  ];
}

/**
 * Figma's Provisioning with SCIM block, on Single sign-on: what the identity provider now decides
 * for the organization, and the address it sends to.
 */
export function ScimBlock({
  status,
  baseUrl,
  required,
  onRequiredChange,
  decisions,
  link,
  labels,
  ...style
}: ScimBlockProps): ReactElement {
  return (
    <Block {...style} label={labels.title}>
      <div className={styles.content}>
        {status ? (
          <span className={styles.start}>
            <Status tone={status.tone}>{status.label}</Status>
          </span>
        ) : null}
        <p className={styles.text}>{labels.description}</p>
        <div className={styles.url}>
          <Field label={labels.baseUrl}>
            <Input readOnly value={baseUrl} />
          </Field>
        </div>
        <SettingRow
          title={labels.require.title}
          description={labels.require.description}
          checked={required}
          onCheckedChange={onRequiredChange}
        />
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns(labels.columns)}
          rows={decisions}
          rowKey={row => row.id}
        />
        {link ? (
          <span className={styles.start}>
            <Link kind="internal" href={link.href} render={link.render} onClick={link.onClick}>
              {link.label}
            </Link>
          </span>
        ) : null}
      </div>
    </Block>
  );
}
