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
  projectTokens,
  projectTokensNote,
  tokensBlockLabels,
  whichTokenLabels,
  whichTokenRows,
} from '../../../fixtures/access-tokens';
import { toastLabels } from '../../../fixtures/labels';
import { projectOverview } from '../../../fixtures/project-overview';
import { FixtureShell } from '../../fixture-shell';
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
  const [gone, setGone] = useState<readonly string[]>([]);
  const [retried, setRetried] = useState(false);
  const [creating, setCreating] = useState(dialog === 'new token');
  const [startStep, setStartStep] = useState<TokenFormStep | undefined>(step);
  const [created, setCreated] = useState<string | undefined>(
    dialog === 'token created' ? 'CI publish' : undefined,
  );
  const [details, setDetails] = useState<string | undefined>(
    dialog === 'token details' ? 'usage' : undefined,
  );
  const [revoking, setRevoking] = useState<string | undefined>(
    dialog === 'revoke' ? 'deploy' : undefined,
  );

  const start = () => {
    setStartStep(undefined);
    setCreating(true);
  };

  const tokens: TokenRow[] = projectTokens
    .filter(token => !gone.includes(token.id))
    .map(token => ({
      ...token,
      action: { label: token.action?.label, onClick: () => setRevoking(token.id) },
    }));
  const named = (id: string | undefined) => projectTokens.find(token => token.id === id);
  const failed = state === 'couldn’t load' && !retried;

  return (
    <FixtureShell
      scope="project"
      startOn={{ section: 'Access Tokens' }}
      action={state === 'no access' ? undefined : { label: accessTokens.newToken, onClick: start }}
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
                lede={text.lede}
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
          {state === 'no access' ? (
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
                  state === 'empty'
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
            onCreated={name => {
              setCreating(false);
              setCreated(name);
            }}
          />
          <TokenCreatedDialog
            open={created !== undefined}
            name={created ?? ''}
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
              setGone(now => (revoking ? [...now, revoking] : now));
              setRevoking(undefined);
              toasts.add({ tone: 'success', title: accessTokens.revoke.done(token?.title ?? '') });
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
 * one project. New token, Token created, Token details and Revoke are the organization's, with
 * the access fixed to this project.
 */
export const ProjectAccessTokensScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    step: { type: 'radio', options: steps, default: 'details' },
    createFails: { type: 'boolean', default: false },
  }),
  render: values => (
    <ProjectAccessTokens key={`${values.state} ${values.dialog} ${values.step}`} {...values} />
  ),
});
