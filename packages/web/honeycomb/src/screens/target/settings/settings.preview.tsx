import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import {
  RegistryTokensBlock,
  type RegistryToken,
} from '../../../components/blocks/settings/registry-tokens-block';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { SlugBlock } from '../../../components/blocks/settings/slug-block';
import { Dialog } from '../../../components/floating/dialog/dialog';
import { ToastProvider, useToast } from '../../../components/floating/toast/toast';
import { ConfirmForm } from '../../../components/forms/confirm-form/confirm-form';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { slugBlockLabels, toastLabels } from '../../../fixtures/labels';
import { registryTokens, targetSettings } from '../../../fixtures/target-settings';
import { FixtureShell } from '../../fixture-shell';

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

const text = targetSettings;
// Stands in for the API turning a slug down: another target in the fixtures has this one.
const taken = 'staging';

function DeleteFields({
  onClose,
  onDone,
}: {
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
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [retried, setRetried] = useState(false);
  const [slug, setSlug] = useState(text.target);
  const [saving, setSaving] = useState(false);
  const [slugError, setSlugError] = useState<string | undefined>();
  const [tokens, setTokens] = useState(state === 'no legacy tokens' ? [] : registryTokens);
  const [revoking, setRevoking] = useState<RegistryToken | undefined>(
    startDialog === 'revoke token' ? registryTokens[0] : undefined,
  );
  const loading = state === 'loading';
  const viewOnly = state === 'view only';
  const close = () => setDialog('none');

  // Figma draws no saving, rejected slug or saved feedback: stand-ins, as on project Settings.
  const save = () => {
    setSaving(true);
    setSlugError(undefined);
    setTimeout(() => {
      setSaving(false);
      if (slug === taken) {
        setSlugError(text.slugTaken);
      } else {
        toasts.add({ tone: 'success', title: text.slugSaved });
      }
    }, 900);
  };

  return (
    <FixtureShell scope="target" startOn={{ section: 'Settings' }}>
      {({ toolbar }) =>
        state === 'not found' ? (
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
                    setSlug(next);
                    setSlugError(undefined);
                  }}
                  onSave={save}
                  saving={saving}
                  error={slugError}
                  labels={slugBlockLabels.target}
                />
                {/* The list needs its own permission, so a viewer without it gets no block. */}
                {tokens.length > 0 && !viewOnly && !loading ? (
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
                    description={viewOnly ? text.delete.noPermission : text.delete.description}
                    actions={[
                      {
                        label: text.delete.submit,
                        variant: 'danger',
                        disabled: viewOnly,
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
                    setTokens(tokens.filter(token => token.id !== revoking?.id));
                    toasts.add({ tone: 'success', title: text.revoke.done(revoking?.name ?? '') });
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
                    onClose={close}
                    onDone={() => {
                      close();
                      toasts.add({ tone: 'success', title: text.delete.done });
                      onDeleted?.();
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
 * Figma's Screen / Target settings, on Page / Article: the slug, the legacy registry tokens a
 * target still has, and Delete target. `view only` can change nothing: the slug is read-only, the
 * token list isn't shown and Delete says which permission it needs. Revoke and Delete ask first.
 * Saving the slug `staging` shows the slug turned down.
 */
export const TargetSettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => <TargetSettings key={`${values.state} ${values.dialog}`} {...values} />,
});
