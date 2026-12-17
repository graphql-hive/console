import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TokensBlock, type TokenRow } from '../../../components/blocks/tokens/tokens-block';
import { WhichTokenBlock } from '../../../components/blocks/tokens/which-token-block';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import type { TokenFormStep } from '../../../components/forms/token-form/token-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import {
  accessTokens,
  tokensBlockLabels,
  whichTokenLabels,
  whichTokenRows,
} from '../../../fixtures/access-tokens';
import { filterRowLabels, toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  AccessTokensAccessDocument,
  createToken,
  DeleteAccessTokenDocument,
  OrganizationAccessTokensDocument,
  toTokens,
} from '../../../fixtures/queries/access-tokens';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { TokenCreatedDialog, TokenDetailsSheet, TokenSheet } from './access-tokens-state';

export const nav: NavPath = 'Screens/Organization/AccessTokens';

const states = ['default', 'empty', 'loading', 'couldn’t load', 'view only', 'no access'] as const;
const dialogs = [
  'none',
  'new token',
  'token created',
  'token created, copied',
  'token details',
  'revoke',
] as const;
const steps = ['details', 'access', 'permissions', 'review'] as const;
const scopes = ['organization', 'project'] as const;

type DialogName = (typeof dialogs)[number];
type Scope = (typeof scopes)[number];
type Values = {
  state: (typeof states)[number];
  dialog: DialogName;
  step: TokenFormStep;
  createFails: boolean;
};

const text = accessTokens;

export function AccessTokens({ state, dialog, step, createFails }: Values): ReactElement {
  const toasts = useToast();
  const { organization, shell } = useScreenOrganization();
  const access = useAnswer(AccessTokensAccessDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  // The API lists tokens only for someone who may manage them, so without that there is no page.
  const noAccess = state === 'no access' || access?.viewerCanManageAccessTokens === false;
  const asked = toTokens(
    useAnswer(OrganizationAccessTokensDocument, { organizationSlug: organization }),
    nectar.now,
  );
  const viewOnly = state === 'view only';
  const [retried, setRetried] = useState(false);
  const [scope, setScope] = useState<Scope | undefined>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [creating, setCreating] = useState(dialog === 'new token');
  // The step control only places the sheet it opens with.
  const [startStep, setStartStep] = useState<TokenFormStep | undefined>(step);
  const [created, setCreated] = useState<{ name: string; key?: string } | undefined>(
    dialog === 'token created' || dialog === 'token created, copied'
      ? { name: 'CI publish' }
      : undefined,
  );
  // The dialogs open on a token that still works.
  const working = asked.find(token => !token.expired)?.id;
  const [details, setDetails] = useState<string | undefined>(
    dialog === 'token details' ? working : undefined,
  );
  const [revoking, setRevoking] = useState<string | undefined>(
    dialog === 'revoke' ? working : undefined,
  );
  // Revokes or deletes: the title when it went through, or why nectar refused it.
  const remove = (id: string, title: string) => {
    const refused = send(DeleteAccessTokenDocument, { input: { accessToken: { byId: id } } });
    toasts.add(refused ? { tone: 'danger', title: refused } : { tone: 'success', title });
  };

  const start = () => {
    setStartStep(undefined);
    setCreating(true);
  };

  const tokens: TokenRow[] = asked
    .filter(token => !scope || token.scope?.label.startsWith(text.filter[scope]))
    .map(token => ({
      id: token.id,
      title: token.title,
      scope: token.scope,
      token: token.token,
      expires: token.expires,
      expired: token.expired,
      action: viewOnly
        ? undefined
        : token.expired
          ? {
              label: text.delete,
              // An expired token does nothing, so it goes without a confirmation.
              onClick: () => remove(token.id, text.deleted(token.title)),
            }
          : { label: text.revoke.action, onClick: () => setRevoking(token.id) },
    }));
  const named = (id: string | undefined) => asked.find(token => token.id === id);
  const failed = state === 'couldn’t load' && !retried;

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      startOn={{ section: 'Access Tokens' }}
      action={
        noAccess
          ? undefined
          : viewOnly
            ? {
                label: text.newToken,
                disabled: true,
                disabledReason: text.noPermission,
                onClick: () => {},
              }
            : { label: text.newToken, onClick: start }
      }
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <PageHead
              titleKind="name"
              overline={text.overline}
              title={text.title}
              lede={text.lede}
            />
          }
        >
          {noAccess ? (
            <NoAccessBlock labels={{ title: text.title, message: text.noAccess }} />
          ) : (
            // Figma sets this page's blocks 24px apart, inside the layout's 48px rhythm.
            <Stack gap={6}>
              <WhichTokenBlock rows={whichTokenRows.organization} labels={whichTokenLabels} />
              <TokensBlock
                scope="organization"
                state={
                  state === 'empty' || (asked.length === 0 && state === 'default')
                    ? 'empty'
                    : state === 'loading'
                      ? 'loading'
                      : failed
                        ? 'error'
                        : 'list'
                }
                tokens={tokens}
                count={tokens.length}
                filter={{
                  labels: filterRowLabels,
                  filters: scope
                    ? [
                        {
                          id: 'scope',
                          name: text.filter.name,
                          value: text.filter[scope],
                          onRemove: () => setScope(undefined),
                        },
                      ]
                    : [],
                  menu: {
                    kind: 'menu',
                    open: menuOpen,
                    onOpenChange: setMenuOpen,
                    content: (
                      <FilterMenu
                        label={filterRowLabels.row}
                        items={scopes.map(entry => ({
                          type: 'action',
                          id: entry,
                          label: text.filter[entry],
                          current: entry === scope,
                          onSelect: () => {
                            setScope(entry === scope ? undefined : entry);
                            setMenuOpen(false);
                          },
                        }))}
                      />
                    ),
                  },
                }}
                onOpen={setDetails}
                onCreate={start}
                onRetry={() => setRetried(true)}
                labels={tokensBlockLabels.organization}
              />
            </Stack>
          )}
          <TokenSheet
            open={creating}
            onOpenChange={setCreating}
            step={startStep}
            fails={createFails}
            onCreated={(name, filled) => {
              const projects = (access?.projects.edges ?? []).map(edge => edge.node);
              const { key, refused } = createToken(organization, projects, filled);
              if (refused) {
                return refused;
              }
              setCreating(false);
              setCreated({ name, key });
            }}
          />
          <TokenCreatedDialog
            open={created !== undefined}
            name={created?.name ?? ''}
            token={created?.key}
            copied={dialog === 'token created, copied'}
            onCopy={() => toasts.add({ title: text.created.copied })}
            onDone={() => setCreated(undefined)}
          />
          <TokenDetailsSheet
            open={details !== undefined}
            onOpenChange={open => (open ? undefined : setDetails(undefined))}
            token={named(details)}
            onRevoke={
              viewOnly
                ? undefined
                : () => {
                    setRevoking(details);
                    setDetails(undefined);
                  }
            }
          />
          <ConfirmDialog
            open={named(revoking)?.title !== undefined}
            title={text.revoke.title(named(revoking)?.title ?? '')}
            labels={{ cancel: text.revoke.cancel, confirm: text.revoke.submit }}
            onCancel={() => setRevoking(undefined)}
            onConfirm={() => {
              const token = named(revoking);
              setRevoking(undefined);
              if (token) {
                remove(token.id, text.revoke.done(token.title));
              }
            }}
          >
            {text.revoke.body}
          </ConfirmDialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Org access tokens, on Page / Article, with nectar's tokens and the Access token
 * management flow: New token opens the four-step sheet (`step` places it), creating shows the
 * token once, a token's title opens its details, and Revoke asks first. An expired token is
 * deleted at once. Creating, revoking and deleting are sent to nectar.
 */
export const AccessTokensScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    step: { type: 'radio', options: steps, default: 'details' },
    createFails: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ToastProvider labels={toastLabels}>
        <AccessTokens key={`${values.state} ${values.dialog} ${values.step}`} {...values} />
      </ToastProvider>
    </Session>
  ),
});
