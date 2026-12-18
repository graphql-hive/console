import type { ReactElement, ReactNode } from 'react';
import {
  Banner,
  SegmentedControl,
  Tag,
  type ButtonAction,
  type TagProps,
} from '@graphql-hive/honeycomb-primitives';
import { Table, type TableColumn } from '../../data/table/table';
import { EmptyState } from '../../layouts/empty-state/empty-state';
import { Block, type BlockProps } from '../block/block';
import type { PageTableQuickFilter } from '../page-table-block/page-table-block';
import { tokensBlockStyles } from './tokens-block.css';

export type TokenRow = {
  id: string;
  /** What the token is for: "CI publish". */
  title: string;
  /** What it can reach, on the organization's list: "Organization", "Project · storefront-api". */
  scope?: { label: string; tone?: TagProps['tone'] };
  /** The start of the token, the rest hidden: "hvo1/8fK2aQ••••". */
  token: string;
  /** When it stops working: "Never", "1 Mar 2027", "Expired 12 Nov". A CDN token never does. */
  expires?: string;
  /** When it was made, for a CDN token: "2 Dec 2026". */
  created?: string;
  /** Draws `expires` as a problem. */
  expired?: boolean;
  /** Revoke, or Delete once it has expired. */
  action?: ButtonAction;
};

export type TokensBlockLabels = {
  /** The block's name: "Tokens", "CDN tokens", "Created elsewhere". */
  title: string;
  /** Under the name: what the list holds. */
  description?: ReactNode;
  columns: {
    title: string;
    scope: string;
    token: string;
    expires: string;
    created: string;
    action: string;
  };
  empty: { title: string; body: ReactNode; action: string };
  /** Under the headings while the list loads: "Loading tokens…" */
  loading: string;
  /** What went wrong and what it didn't touch. */
  error: ReactNode;
  retry: string;
};

export type TokensBlockProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /**
   * `organization` lists tokens with what they reach, as the organization's own list and every
   * Created elsewhere list do; `project` lists a project's own; `target` lists a target's CDN
   * tokens, with when each was made.
   */
  scope: 'organization' | 'project' | 'target';
  state?: 'list' | 'empty' | 'loading' | 'error';
  tokens: readonly TokenRow[];
  /** How many tokens there are, in a chip after the name. */
  count?: ReactNode;
  /** An All, Organization or Project switch over the organization's list. */
  quickFilter?: PageTableQuickFilter;
  /** A line under the list, such as where the organization's tokens are. */
  note?: ReactNode;
  /** A token's title was chosen: the app shows its details. Without it titles are plain text. */
  onOpen?: (id: string) => void;
  /** Starts a new token, from the empty list. */
  onCreate: () => void;
  onRetry: () => void;
  labels: TokensBlockLabels;
};

function columns(
  scope: TokensBlockProps['scope'],
  labels: TokensBlockLabels['columns'],
  onOpen: TokensBlockProps['onOpen'],
): TableColumn<TokenRow>[] {
  const wide = scope !== 'organization';
  return [
    {
      key: 'title',
      header: labels.title,
      kind: 'custom',
      render: row =>
        onOpen ? (
          // Figma opens a token's details "from a row" and draws no way in: a stand-in.
          <button type="button" className={tokensBlockStyles.open} onClick={() => onOpen(row.id)}>
            {row.title}
          </button>
        ) : (
          <span className={tokensBlockStyles.title}>{row.title}</span>
        ),
    },
    ...(wide
      ? []
      : [
          {
            key: 'scope',
            header: labels.scope,
            width: 190,
            kind: 'custom',
            render: row => (row.scope ? <Tag tone={row.scope.tone}>{row.scope.label}</Tag> : null),
          } satisfies TableColumn<TokenRow>,
        ]),
    {
      key: 'token',
      header: labels.token,
      width: wide ? 170 : 150,
      font: 'code',
      tone: 'secondary',
      value: row => row.token,
    },
    scope === 'target'
      ? {
          key: 'created',
          header: labels.created,
          width: 130,
          tone: 'secondary',
          value: row => row.created ?? '',
        }
      : {
          key: 'expires',
          header: labels.expires,
          width: wide ? 130 : 110,
          tone: row => (row.expired ? 'danger' : 'secondary'),
          value: row => row.expires ?? '',
        },
    { key: 'action', header: labels.action, width: 84, kind: 'action', action: row => row.action },
  ];
}

/**
 * Figma's Tokens block: the tokens made on one Access Tokens page, and, as Figma's Created
 * elsewhere block, the ones made elsewhere that can reach it. A failed load takes
 * the whole block's place with a Banner, since nothing about the list can be trusted then.
 */
export function TokensBlock({
  scope,
  state = 'list',
  tokens,
  count,
  quickFilter,
  note,
  onOpen,
  onCreate,
  onRetry,
  labels,
  ...style
}: TokensBlockProps): ReactElement {
  if (state === 'error') {
    return (
      <Banner tone="danger" action={{ label: labels.retry, onClick: onRetry }}>
        {labels.error}
      </Banner>
    );
  }
  return (
    <Block
      {...style}
      label={labels.title}
      description={labels.description}
      count={state === 'list' ? count : undefined}
    >
      <div className={tokensBlockStyles.content}>
        {quickFilter ? (
          <div>
            <SegmentedControl
              aria-label={quickFilter.label}
              value={quickFilter.value}
              onValueChange={quickFilter.onValueChange}
              options={quickFilter.options}
            />
          </div>
        ) : null}
        {state === 'empty' ? (
          <EmptyState
            size="block"
            title={labels.empty.title}
            action={{ label: labels.empty.action, onClick: onCreate }}
          >
            {labels.empty.body}
          </EmptyState>
        ) : (
          <Table
            label={labels.title}
            density="comfortable"
            columns={columns(scope, labels.columns, onOpen)}
            rows={state === 'loading' ? [] : tokens}
            rowKey={row => row.id}
            empty={state === 'loading' ? { message: labels.loading } : undefined}
          />
        )}
        {note ? <p className={tokensBlockStyles.note}>{note}</p> : null}
      </div>
    </Block>
  );
}
