import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import {
  RegistryTokensBlock,
  type RegistryToken,
} from '../../../components/blocks/settings/registry-tokens-block';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { SlugBlock } from '../../../components/blocks/settings/slug-block';
import { ConfirmForm } from '../../../components/forms/confirm-form/confirm-form';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { slugBlockLabels, toastLabels } from '../../../fixtures/labels';
import { nectar, send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  DeleteTargetDocument,
  RevokeRegistryTokenDocument,
  TargetRegistryTokensDocument,
  TargetSettingsDocument,
  toRegistryTokens,
  UpdateTargetSlugDocument,
} from '../../../fixtures/queries/target-settings';
import { targetSettingsFor } from '../../../fixtures/target-settings';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Settings';

const states = [
  'default',
  'no legacy tokens',
  'view only',
  'loading',
  'couldn’t load',
  'not found',
] as const;
const dialogs = ['none', 'delete target', 'revoke token'] as const;

type DialogName = (typeof dialogs)[number];
type Values = { state: (typeof states)[number]; dialog: DialogName };

type Props = Values & {
  /** New access token: the app goes to the project's Access tokens page. */
  onNewToken?: () => void;
  /** After the target is deleted: the app goes to the project's Overview. */
  onDeleted?: () => void;
};

type Text = ReturnType<typeof targetSettingsFor>;

function DeleteFields({
  text,
  onClose,
  onDone,
}: {
  text: Text;
  onClose: () => void;
  onDone: () => void;
}): ReactElement {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <ConfirmForm
      confirm={{
        label: text.delete.confirm,
        value: typed,
        onValueChange: setTyped,
        expected: text.target,
      }}
      // Figma draws no deleting state: the button off while it goes is a stand-in.
      busy={busy}
      labels={{ cancel: text.cancel, submit: text.delete.submit }}
      onCancel={onClose}
      onSubmit={() => {
        setBusy(true);
        setTimeout(onDone, 900);
      }}
    />
  );
}

export function Settings({
  state,
  dialog: startDialog,
  onNewToken,
  onDeleted,
}: Props): ReactElement {
  const toasts = useToast();
  const { organization, project, target: placed, shell } = useScreenPlace('target');
  // The shell keeps the address it had, so the page follows a slug it changed itself.
  const [moved, setMoved] = useState<{ from: string; to: string }>();
  const target = moved?.from === placed ? moved.to : placed;
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: target };
  const data = useAnswer(TargetSettingsDocument, selector)?.organizationBySlug?.projectBySlug
    ?.targetBySlug;
  const asked = toRegistryTokens(useAnswer(TargetRegistryTokensDocument, { selector }), nectar.now);
  const text = targetSettingsFor(target);
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [retried, setRetried] = useState(false);
  const [typed, setTyped] = useState<{ for: string; slug: string }>();
  const slug = typed?.for === target ? typed.slug : target;
  const [slugError, setSlugError] = useState<string | undefined>();
  const tokens = state === 'no legacy tokens' ? [] : asked;
  const [revoking, setRevoking] = useState<RegistryToken | undefined>(
    startDialog === 'revoke token' ? asked[0] : undefined,
  );
  const loading = state === 'loading';
  const viewOnly = state === 'view only' || data?.viewerCanModifySettings === false;
  const canDelete = !viewOnly && data?.viewerCanDelete !== false;
  const close = () => setDialog('none');

  // Figma draws no rejected slug or saved feedback: stand-ins, as on project Settings.
  const save = () => {
    const refused = send(UpdateTargetSlugDocument, {
      input: { target: { bySelector: selector }, slug },
    });
    setSlugError(refused);
    if (!refused) {
      setMoved({ from: placed, to: slug });
      toasts.add({ tone: 'success', title: text.slugSaved });
    }
  };

  return (
    <FixtureShell scope="target" {...shell} startOn={{ section: 'Settings' }}>
      {({ toolbar }) =>
        state === 'not found' || (!data && !loading) ? (
          <PageArticle toolbar={toolbar}>
            <NotHere title={text.notFound.title} lede={text.notFound.lede} actions={[]} />
          </PageArticle>
        ) : (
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
            {state === 'couldn’t load' && !retried ? (
              <Banner tone="danger" action={{ label: text.retry, onClick: () => setRetried(true) }}>
                {text.failed}
              </Banner>
            ) : (
              <Stack gap={6}>
                <SlugBlock
                  state={loading ? 'loading' : viewOnly ? 'view-only' : 'default'}
                  value={slug}
                  onValueChange={next => {
                    setTyped({ for: target, slug: next });
                    setSlugError(undefined);
                  }}
                  onSave={save}
                  error={slugError}
                  labels={slugBlockLabels.target}
                />
                {/* The list needs its own permission, so a viewer without it gets no block. */}
                {tokens.length > 0 &&
                !viewOnly &&
                !loading &&
                data?.viewerCanModifyTargetAccessToken !== false ? (
                  <RegistryTokensBlock
                    tokens={tokens}
                    onRevoke={token => {
                      setRevoking(token);
                      setDialog('revoke token');
                    }}
                    action={{ label: text.tokens.newToken, onClick: () => onNewToken?.() }}
                    labels={text.tokens}
                  />
                ) : null}
                {loading ? null : (
                  <SettingsActionBlock
                    label={text.delete.label}
                    description={canDelete ? text.delete.description : text.delete.noPermission}
                    actions={[
                      {
                        label: text.delete.submit,
                        variant: 'danger',
                        disabled: !canDelete,
                        onClick: () => setDialog('delete target'),
                      },
                    ]}
                  />
                )}
              </Stack>
            )}
            <Dialog
              open={dialog === 'revoke token' && revoking !== undefined}
              alert
              onOpenChange={next => (next ? undefined : close())}
              title={text.revoke.title(revoking?.name ?? '')}
              actions={[
                { label: text.cancel, variant: 'secondary', onClick: close },
                {
                  label: text.revoke.submit,
                  variant: 'danger',
                  onClick: () => {
                    close();
                    const refused = send(RevokeRegistryTokenDocument, {
                      input: { ...selector, tokenIds: revoking ? [revoking.id] : [] },
                    });
                    toasts.add(
                      refused
                        ? { tone: 'danger', title: refused }
                        : { tone: 'success', title: text.revoke.done(revoking?.name ?? '') },
                    );
                  },
                },
              ]}
            >
              {text.revoke.body}
            </Dialog>
            <Dialog
              open={dialog === 'delete target'}
              alert
              onOpenChange={next => (next ? undefined : close())}
              title={text.delete.title}
              content={
                dialog === 'delete target' ? (
                  <DeleteFields
                    text={text}
                    onClose={close}
                    onDone={() => {
                      close();
                      const refused = send(DeleteTargetDocument, {
                        input: { target: { bySelector: selector } },
                      });
                      if (refused) {
                        toasts.add({ tone: 'danger', title: refused });
                      } else {
                        toasts.add({ tone: 'success', title: text.delete.done });
                        onDeleted?.();
                      }
                    }}
                  />
                ) : null
              }
            >
              {text.delete.body}
            </Dialog>
          </PageArticle>
        )
      }
    </FixtureShell>
  );
}

export function TargetSettings(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Settings {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Target settings, on Page / Article, with the target from nectar: the slug, the
 * legacy registry tokens a target still has, and Delete target. All three are sent to nectar and
 * stay until `reset`. `view only` can change nothing: the slug is read-only, the token list isn't
 * shown and Delete says which permission it needs. Revoke and Delete ask first. Saving the slug
 * `staging` shows the slug turned down.
 */
export const TargetSettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <TargetSettings key={`${state} ${dialog}`} state={state} dialog={dialog} />
    </Session>
  ),
});
