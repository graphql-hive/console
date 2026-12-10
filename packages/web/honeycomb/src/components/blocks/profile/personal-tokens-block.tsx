import type { ReactElement, ReactNode } from 'react';
import {
  Banner,
  Button,
  Icon,
  Menu,
  RowContent,
  type ButtonAction,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { ActionRow } from './action-row';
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

type TokenItemProps = PersonalToken & { stopped: boolean };

function PersonalTokensBlockTokenItem({
  title,
  subtitle,
  expires,
  expired = false,
  menu,
  stopped,
}: TokenItemProps): ReactElement {
  const tone = expired && !stopped ? 'danger' : 'default';
  return (
    <li className={profileStyles.tokenRow} {...(stopped ? { 'data-disabled': '' } : {})}>
      <RowContent
        start={
          <span className={profileStyles.lead[tone]}>
            <Icon name="key" />
          </span>
        }
        subtitle={<span className={profileStyles.tokenQuiet}>{subtitle}</span>}
        type={<span className={profileStyles.tokenQuiet}>{expires}</span>}
        end={
          menu && !stopped ? (
            <span className={profileStyles.tokenMenu}>
              <Menu
                align="end"
                trigger={
                  <Button iconOnly variant="ghost" size="xs" icon="dots-three" label={menu.label} />
                }
                items={menu.items}
              />
            </span>
          ) : undefined
        }
      >
        <span className={profileStyles.tokenTitle[tone]}>{title}</span>
      </RowContent>
    </li>
  );
}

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
      <ActionRow
        title={name}
        description={loading ? loadingLabel : summary}
        action={action ? { ...action, disabled: loading || action.disabled } : undefined}
      />
      {tokens.length > 0 && !loading ? (
        <ul className={profileStyles.tokens}>
          {tokens.map(token => (
            <PersonalTokensBlockTokenItem key={token.id} {...token} stopped={stopped} />
          ))}
        </ul>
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
      <div className={profileStyles.content} aria-busy={state === 'loading' || undefined}>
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
      </div>
    </Block>
  );
}
