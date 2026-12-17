import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { NoAccessBlock } from '../../../components/blocks/no-access-block/no-access-block';
import { TokensBlock, type TokenRow } from '../../../components/blocks/tokens/tokens-block';
import { WhichTokenBlock } from '../../../components/blocks/tokens/which-token-block';
import { ConfirmDialog } from '../../../components/floating/confirm-dialog/confirm-dialog';
import type { TokenFormStep } from '../../../components/forms/token-form/token-form';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import {
  accessTokens,
  projectAccessTokens,
  projectTokensNote,
  tokensBlockLabels,
  whichTokenLabels,
  whichTokenRows,
} from '../../../fixtures/access-tokens';
import { toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { projectOverview } from '../../../fixtures/project-overview';
import { DeleteAccessTokenDocument } from '../../../fixtures/queries/access-tokens';
import {
  createProjectToken,
  ProjectAccessTokensDocument,
  ProjectTokensAccessDocument,
  toProjectTokens,
} from '../../../fixtures/queries/project-access-tokens';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';
import {
  TokenCreatedDialog,
  TokenDetailsSheet,
  TokenSheet,
} from '../../organization/access-tokens/access-tokens-state';

export const nav: NavPath = 'Screens/Project/AccessTokens';

const states = ['default', 'empty', 'loading', 'couldn’t load', 'no access', 'legacy v1'] as const;
const dialogs = ['none', 'new token', 'token created', 'token details', 'revoke'] as const;
const steps = ['details', 'access', 'permissions', 'review'] as const;

type Values = {
  state: (typeof states)[number];
  dialog: (typeof dialogs)[number];
  step: TokenFormStep;
  createFails: boolean;
};

const text = projectAccessTokens;

export function Tokens({
  state,
  dialog,
  step,
  createFails,
  onOpenComposition,
}: Values & { onOpenComposition?: () => void }): ReactElement {
  const toasts = useToast();
  const { organization, project, shell } = useScreenPlace('project');
  const place = { organizationSlug: organization, projectSlug: project };
  const access = useAnswer(ProjectTokensAccessDocument, place)?.organizationBySlug?.projectBySlug;
  // The API lists tokens only for someone who may manage them, so without that there is no page.
  const noAccess = state === 'no access' || access?.viewerCanManageProjectAccessTokens === false;
  const asked = toProjectTokens(useAnswer(ProjectAccessTokensDocument, place), nectar.now);
  const [retried, setRetried] = useState(false);
  const [creating, setCreating] = useState(dialog === 'new token');
  const [startStep, setStartStep] = useState<TokenFormStep | undefined>(step);
  const [created, setCreated] = useState<{ name: string; key?: string } | undefined>(
    dialog === 'token created' ? { name: 'CI publish' } : undefined,
  );
  // The dialogs open on a token that still works.
  const working = asked.find(token => !token.expired)?.id;
  const [details, setDetails] = useState<string | undefined>(
    dialog === 'token details' ? working : undefined,
  );
  const [revoking, setRevoking] = useState<string | undefined>(
    dialog === 'revoke' ? working : undefined,
  );

  const start = () => {
    setStartStep(undefined);
    setCreating(true);
  };

  const tokens: TokenRow[] = asked.map(token => ({
    id: token.id,
    title: token.title,
    token: token.token,
    expires: token.expires,
    expired: token.expired,
    action: { label: accessTokens.revoke.action, onClick: () => setRevoking(token.id) },
  }));
  const named = (id: string | undefined) => asked.find(token => token.id === id);
  // A project nectar doesn't have shows as one that couldn't be loaded.
  const failed = (state === 'couldn’t load' && !retried) || (!access && state !== 'loading');

  return (
    <FixtureShell
      scope="project"
      {...shell}
      startOn={{ section: 'Access Tokens' }}
      action={noAccess || !access ? undefined : { label: accessTokens.newToken, onClick: start }}
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="name"
                overline={text.overline}
                title={text.title}
                lede={text.ledeFor(project)}
              />
              {state === 'legacy v1' ? (
                <Banner
                  tone="warning"
                  action={{
                    label: projectOverview.legacy.action,
                    onClick: () => onOpenComposition?.(),
                  }}
                >
                  {projectOverview.legacy.text}
                </Banner>
              ) : null}
            </>
          }
        >
          {noAccess ? (
            // Figma doesn't draw this page without the permission: a stand-in that names it.
            <NoAccessBlock labels={{ title: text.title, message: text.noAccess }} />
          ) : (
            <Stack gap={6}>
              {failed ? null : (
                <WhichTokenBlock rows={whichTokenRows.project} labels={whichTokenLabels} />
              )}
              <TokensBlock
                scope="project"
                state={
                  state === 'empty' || (asked.length === 0 && state === 'default' && !failed)
                    ? 'empty'
                    : state === 'loading'
                      ? 'loading'
                      : failed
                        ? 'error'
                        : 'list'
                }
                tokens={tokens}
                count={tokens.length}
                note={state === 'empty' || state === 'loading' ? undefined : projectTokensNote}
                onOpen={setDetails}
                onCreate={start}
                onRetry={() => setRetried(true)}
                labels={tokensBlockLabels.project}
              />
            </Stack>
          )}
          {/* Figma draws these only for the organization: the same sheet and dialogs, for a project. */}
          <TokenSheet
            kind="project"
            open={creating}
            onOpenChange={setCreating}
            step={startStep}
            fails={createFails}
            onCreated={(name, filled) => {
              const targets = (access?.targets.edges ?? []).map(edge => edge.node);
              const { key, refused } = createProjectToken(access?.id ?? '', targets, filled);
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
          <TokenDetailsSheet
            open={details !== undefined}
            onOpenChange={open => (open ? undefined : setDetails(undefined))}
            token={named(details)}
            onRevoke={() => {
              setRevoking(details);
              setDetails(undefined);
            }}
          />
          <ConfirmDialog
            open={named(revoking)?.title !== undefined}
            title={accessTokens.revoke.title(named(revoking)?.title ?? '')}
            labels={{ cancel: accessTokens.revoke.cancel, confirm: accessTokens.revoke.submit }}
            onCancel={() => setRevoking(undefined)}
            onConfirm={() => {
              const token = named(revoking);
              setRevoking(undefined);
              if (token) {
                const refused = send(DeleteAccessTokenDocument, {
                  input: { accessToken: { byId: token.id } },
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
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function ProjectAccessTokens(props: Parameters<typeof Tokens>[0]): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Tokens {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Project access tokens, on Page / Article: the organization's list, narrowed to
 * one project, with the project's tokens from nectar. New token, Token created, Token details and
 * Revoke are the organization's, with the access fixed to this project; creating and revoking are
 * sent to nectar.
 */
export const ProjectAccessTokensScreen = createPreview({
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
      <ProjectAccessTokens key={`${values.state} ${values.dialog} ${values.step}`} {...values} />
    </Session>
  ),
});
