import type { ReactElement, ReactNode } from 'react';
import {
  Banner,
  SettingRow,
  Stack,
  type ButtonAction,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { ActionList, type ActionEntry } from '../action-list/action-list';
import { Block, type BlockProps } from '../block/block';
import { profileStyles } from './profile.css';

export type PersonalToken = {
  id: string;
  /** What the token is for: "Local development". */
  title: string;
  /** The start of the token and when it was made: "aB3k9… · created 2 Oct 2026". */
  subtitle: ReactNode;
  /** When it stops working, or that it has: "expires 2 Jan 2027", "no expiry", "not working". */
  expires: ReactNode;
  /** Draws the token as a problem. */
  expired?: boolean;
  /** What can be done with the token, behind a button at the row's end. `label` names the button. */
  menu?: { label: string; items: MenuItems };
};

export type PersonalTokenOrganization = {
  id: string;
  /** The organization's slug. */
  name: string;
  /** How many tokens there are, or why there can't be any: "2 tokens", "No tokens yet". */
  summary: ReactNode;
  /** Create token. Left out when the person's role there can't create one. */
  action?: ButtonAction;
  /** The role lost the permission: the tokens are shown as no longer working. */
  stopped?: boolean;
  tokens: readonly PersonalToken[];
};

export type PersonalTokensBlockLabels = {
  /** The block's name: "Personal access tokens". */
  title: string;
  /** What a personal token is, one paragraph per entry. */
  description: readonly ReactNode[];
  /** Under each organization while its tokens load: "Loading tokens…" */
  loading: string;
  /** What went wrong. */
  error: ReactNode;
  retry: string;
};

export type PersonalTokensBlockProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  state?: 'list' | 'loading' | 'error';
  /** Every organization the person is in, each with the tokens that act as them there. */
  organizations: readonly PersonalTokenOrganization[];
  onRetry: () => void;
  labels: PersonalTokensBlockLabels;
};

const tokenEntry = (
  { title, subtitle, expires, expired = false, menu }: PersonalToken,
  stopped: boolean,
): ActionEntry => {
  const tone = expired && !stopped ? 'danger' : 'default';
  return {
    icon: 'key',
    title,
    subtitle,
    type: expires,
    tone,
    titleTone: tone,
    menu,
    disabled: stopped,
  };
};

type OrganizationItemProps = PersonalTokenOrganization & { loading: boolean; loadingLabel: string };

function PersonalTokensBlockItem({
  name,
  summary,
  action,
  stopped = false,
  tokens,
  loading,
  loadingLabel,
}: OrganizationItemProps): ReactElement {
  return (
    <li>
      <SettingRow
        title={name}
        description={loading ? loadingLabel : summary}
        action={action ? { ...action, disabled: loading || action.disabled } : undefined}
      />
      {tokens.length > 0 && !loading ? (
        <div className={profileStyles.tokens}>
          <ActionList items={tokens.map(token => tokenEntry(token, stopped))} />
        </div>
      ) : null}
    </li>
  );
}

/**
 * Figma's Personal access tokens block, on Profile settings: the tokens that act as the person,
 * grouped by the organization each belongs to. A failed load puts a Banner in the list's place.
 */
export function PersonalTokensBlock({
  state = 'list',
  organizations,
  onRetry,
  labels,
  ...style
}: PersonalTokensBlockProps): ReactElement {
  return (
    <Block {...style} label={labels.title}>
      <Stack gap={3} render={<div aria-busy={state === 'loading' || undefined} />}>
        {labels.description.map((paragraph, index) => (
          <p key={index} className={profileStyles.text}>
            {paragraph}
          </p>
        ))}
        {state === 'error' ? (
          <Banner tone="danger" action={{ label: labels.retry, onClick: onRetry }}>
            {labels.error}
          </Banner>
        ) : (
          <ul className={profileStyles.rows}>
            {organizations.map(organization => (
              <PersonalTokensBlockItem
                key={organization.id}
                {...organization}
                loading={state === 'loading'}
                loadingLabel={labels.loading}
              />
            ))}
          </ul>
        )}
      </Stack>
    </Block>
  );
}
