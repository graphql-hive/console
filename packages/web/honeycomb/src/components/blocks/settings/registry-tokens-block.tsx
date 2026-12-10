import type { ReactElement, ReactNode } from 'react';
import { Button, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { Block, type BlockProps } from '../block/block';
import { settingsActionBlockStyles as styles } from './settings-action-block.css';

export type RegistryToken = {
  id: string;
  name: string;
  /** The start of the token, the rest hidden: "8f3a••••". */
  token: string;
  /** "Read and write" or "Read only". */
  access: string;
  /** "2 hours ago", or "Not used yet". */
  lastUsed: string;
};

export type RegistryTokensBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels' | 'loading'
> & {
  tokens: readonly RegistryToken[];
  /** Revoke on a row. The host asks first. */
  onRevoke: (token: RegistryToken) => void;
  /** Under the table: where a new token is made now. */
  action?: ButtonAction;
  labels: {
    /** The block's name: "Legacy registry tokens". */
    title: string;
    /** What these tokens are, and what replaced them. */
    description: ReactNode;
    columns: { name: string; token: string; access: string; lastUsed: string; revoke: string };
    revoke: string;
  };
};

/**
 * Figma's Legacy registry tokens block on a target's Settings: the old, target-only tokens that
 * still work, each with Revoke. No token is made here, so the button under the table goes to
 * access tokens.
 */
export function RegistryTokensBlock({
  tokens,
  onRevoke,
  action,
  labels,
  ...block
}: RegistryTokensBlockProps): ReactElement {
  const quiet = (key: 'access' | 'lastUsed', width: number): TableColumn<RegistryToken> => ({
    key,
    header: labels.columns[key],
    width,
    font: 'interface',
    tone: 'secondary',
    value: row => row[key],
  });
  const columns: TableColumn<RegistryToken>[] = [
    { key: 'name', header: labels.columns.name, font: 'interface', value: row => row.name },
    {
      key: 'token',
      header: labels.columns.token,
      width: 120,
      font: 'code',
      tone: 'secondary',
      value: row => row.token,
    },
    quiet('access', 130),
    quiet('lastUsed', 120),
    {
      key: 'revoke',
      header: labels.columns.revoke,
      kind: 'action',
      width: 84,
      action: row => ({ label: labels.revoke, onClick: () => onRevoke(row) }),
    },
  ];
  return (
    <Block {...block} label={labels.title}>
      <div className={styles.content}>
        <p className={styles.text}>{labels.description}</p>
        <Table
          label={labels.title}
          density="comfortable"
          columns={columns}
          rows={tokens}
          rowKey={row => row.id}
        />
        {action ? (
          <div className={styles.actions}>
            <Button
              size="sm"
              variant={action.variant ?? 'secondary'}
              icon={action.icon}
              disabled={action.disabled}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          </div>
        ) : null}
      </div>
    </Block>
  );
}
