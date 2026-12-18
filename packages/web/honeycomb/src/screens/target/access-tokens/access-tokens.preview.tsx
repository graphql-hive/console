import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import {
  RegistryTokensBlock,
  type RegistryToken,
} from '../../../components/blocks/settings/registry-tokens-block';
import { TokensBlock, type TokenRow } from '../../../components/blocks/tokens/tokens-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import type { TokenFormStep } from '../../../components/forms/token-form/token-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import {
  accessTokens,
  elsewhereLabelsFor,
  targetAccessTokens,
  tokensBlockLabelsFor,
} from '../../../fixtures/access-tokens';
import { toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { PlaceNotes, tokenNotesFor } from '../../../fixtures/place-notes';
import {
  AccessTokensAccessDocument,
  OrganizationAccessTokensDocument,
  reaching,
  toTokens,
} from '../../../fixtures/queries/access-tokens';
import { ProjectTokensAccessDocument } from '../../../fixtures/queries/project-access-tokens';
import {
  createTokenOfKind,
  DeleteCdnAccessTokenDocument,
  TargetCdnTokensDocument,
  TargetTokensAccessDocument,
  toCdnTokens,
} from '../../../fixtures/queries/target-access-tokens';
import {
  RevokeRegistryTokenDocument,
  TargetRegistryTokensDocument,
  toRegistryTokens,
} from '../../../fixtures/queries/target-settings';
import { targetSettingsFor } from '../../../fixtures/target-settings';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';
import {
  TokenCreatedDialog,
  TokenSheet,
} from '../../organization/access-tokens/access-tokens-state';

export const nav: NavPath = 'Screens/Target/AccessTokens';

const states = [
  'default',
  'no legacy tokens',
  'empty',
  'loading',
  'couldn’t load',
  'no access',
] as const;
const dialogs = ['none', 'new token', 'token created', 'revoke', 'revoke legacy'] as const;
const steps = ['details', 'review'] as const;

type Values = {
  state: (typeof states)[number];
  dialog: (typeof dialogs)[number];
  step: TokenFormStep;
  createFails: boolean;
};

const text = targetAccessTokens;

function Tokens({ state, dialog, step, createFails }: Values): ReactElement {
  const toasts = useToast();
  const { organization, project, target, shell } = useScreenPlace('target');
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: target };
  const names = { organization, project, target };
  const access = useAnswer(TargetTokensAccessDocument, selector)?.organizationBySlug?.projectBySlug
    ?.targetBySlug;
  const projectSide = useAnswer(ProjectTokensAccessDocument, {
    organizationSlug: organization,
    projectSlug: project,
  })?.organizationBySlug?.projectBySlug;
  const organizationSide = useAnswer(AccessTokensAccessDocument, {
    organizationSlug: organization,
  })?.organizationBySlug;
  // The API lists CDN tokens only for someone who may manage them, so without that there is no page.
  const noAccess = state === 'no access' || access?.viewerCanModifyCDNAccessToken === false;
  const asked = toCdnTokens(useAnswer(TargetCdnTokensDocument, selector));
  const legacy = toRegistryTokens(
    useAnswer(TargetRegistryTokensDocument, { selector }),
    nectar.now,
  );
  const elsewhere = reaching(
    toTokens(
      useAnswer(OrganizationAccessTokensDocument, { organizationSlug: organization }),
      nectar.now,
    ),
    project,
    ['Organization', 'Project'],
  ).map(({ id, title, scope, token, expires, expired }) => ({
    id,
    title,
    scope,
    token,
    expires,
    expired,
  }));
  const settings = targetSettingsFor(target);
  const [retried, setRetried] = useState(false);
  const [creating, setCreating] = useState(dialog === 'new token');
  const [startStep, setStartStep] = useState<TokenFormStep | undefined>(step);
  const [created, setCreated] = useState<{ name: string; key?: string } | undefined>(
    dialog === 'token created' ? { name: 'Gateway, production' } : undefined,
  );
  const [revoking, setRevoking] = useState<string | undefined>(
    dialog === 'revoke' ? asked[0]?.id : undefined,
  );
  const [revokingLegacy, setRevokingLegacy] = useState<RegistryToken | undefined>(
    dialog === 'revoke legacy' ? legacy[0] : undefined,
  );

  const start = () => {
    setStartStep(undefined);
    setCreating(true);
  };

  const tokens: TokenRow[] = asked.map(token => ({
    ...token,
    action: { label: accessTokens.revoke.action, onClick: () => setRevoking(token.id) },
  }));
  const named = (id: string | undefined) => asked.find(token => token.id === id);
  const loading = state === 'loading';
  // A target nectar doesn't have shows as one that couldn't be loaded.
  const failed = (state === 'couldn’t load' && !retried) || (!access && !loading);
  const shownLegacy =
    state === 'no legacy tokens' || state === 'empty' || loading || failed ? [] : legacy;

  return (
    <FixtureShell
      scope="target"
      {...shell}
      startOn={{ section: 'Access Tokens' }}
      action={noAccess || !access ? undefined : { label: text.newToken, onClick: start }}
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          notes={noAccess ? undefined : <PlaceNotes notes={tokenNotesFor('target', names)} />}
          head={
            <PageHead
              titleKind="name"
              overline={text.overline}
              title={text.title}
              lede={text.ledeFor(target)}
            />
          }
        >
          {noAccess ? (
            // Figma doesn't draw this page without the permission: a stand-in that names it.
            <NoAccessBlock labels={{ title: text.title, message: text.noAccess }} />
          ) : (
            <Stack gap={6}>
              <TokensBlock
                scope="target"
                state={
                  state === 'empty' || (asked.length === 0 && state === 'default' && !failed)
                    ? 'empty'
                    : loading
                      ? 'loading'
                      : failed
                        ? 'error'
                        : 'list'
                }
                tokens={tokens}
                onCreate={start}
                onRetry={() => setRetried(true)}
                labels={tokensBlockLabelsFor('target', names)}
              />
              {/* The list needs its own permission, so a viewer without it gets no block. */}
              {shownLegacy.length > 0 && access?.viewerCanModifyTargetAccessToken !== false ? (
                <RegistryTokensBlock
                  tokens={shownLegacy}
                  onRevoke={setRevokingLegacy}
                  labels={settings.tokens}
                />
              ) : null}
              {failed || state === 'empty' || (!loading && elsewhere.length === 0) ? null : (
                <TokensBlock
                  scope="organization"
                  state={loading ? 'loading' : 'list'}
                  tokens={elsewhere}
                  count={elsewhere.length}
                  onCreate={start}
                  onRetry={() => setRetried(true)}
                  labels={elsewhereLabelsFor('target', names)}
                />
              )}
            </Stack>
          )}
          <TokenSheet
            kind="cdn"
            makeable={['cdn', 'project', 'organization', 'personal']}
            names={names}
            open={creating}
            onOpenChange={setCreating}
            step={startStep}
            fails={createFails}
            onCreated={(name, filled) => {
              const { key, refused } = createTokenOfKind(
                {
                  organizationSlug: organization,
                  projects: (organizationSide?.projects.edges ?? []).map(edge => edge.node),
                  project: {
                    id: projectSide?.id ?? '',
                    targets: (projectSide?.targets.edges ?? []).map(edge => edge.node),
                  },
                  target: selector,
                },
                filled,
              );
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
            onCopy={() => toasts.add({ title: accessTokens.created.copied })}
            onDone={() => setCreated(undefined)}
          />
          <ConfirmDialog
            open={named(revoking) !== undefined}
            title={accessTokens.revoke.title(named(revoking)?.title ?? '')}
            labels={{ cancel: accessTokens.revoke.cancel, confirm: accessTokens.revoke.submit }}
            onCancel={() => setRevoking(undefined)}
            onConfirm={() => {
              const token = named(revoking);
              setRevoking(undefined);
              if (token) {
                const refused = send(DeleteCdnAccessTokenDocument, {
                  input: { target: { bySelector: selector }, cdnAccessTokenId: token.id },
                });
                toasts.add(
                  refused
                    ? { tone: 'danger', title: refused }
                    : { tone: 'success', title: accessTokens.revoke.done(token.title) },
                );
              }
            }}
          >
            {accessTokens.revoke.body}
          </ConfirmDialog>
          <Dialog
            open={revokingLegacy !== undefined}
            alert
            onOpenChange={next => (next ? undefined : setRevokingLegacy(undefined))}
            title={settings.revoke.title(revokingLegacy?.name ?? '')}
            actions={[
              {
                label: settings.cancel,
                variant: 'secondary',
                onClick: () => setRevokingLegacy(undefined),
              },
              {
                label: settings.revoke.submit,
                variant: 'danger',
                onClick: () => {
                  const token = revokingLegacy;
                  setRevokingLegacy(undefined);
                  const refused = send(RevokeRegistryTokenDocument, {
                    input: { ...selector, tokenIds: token ? [token.id] : [] },
                  });
                  toasts.add(
                    refused
                      ? { tone: 'danger', title: refused }
                      : { tone: 'success', title: settings.revoke.done(token?.name ?? '') },
                  );
                },
              },
            ]}
          >
            {settings.revoke.body}
          </Dialog>
        </PageArticle>
      )}
    </FixtureShell>
  );
}

function TargetAccessTokens(props: Values): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Tokens {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Target access tokens, on Page / Article: the target's CDN tokens and the legacy
 * registry tokens it still has, from nectar, then the organization and project tokens made
 * elsewhere that can reach it, with notes on where the other kinds are made. New token opens the
 * sheet on a CDN token, in two steps; Change kind can switch it to any other kind. Creating and
 * revoking are sent to nectar.
 */
export const TargetAccessTokensScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    step: { type: 'radio', options: steps, default: 'details' },
    createFails: { type: 'boolean', default: false },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <TargetAccessTokens key={`${values.state} ${values.dialog} ${values.step}`} {...values} />
    </Session>
  ),
});
