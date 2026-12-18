import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { SlugBlock } from '../../../components/blocks/settings/slug-block';
import { ConfirmForm } from '../../../components/forms/confirm-form/confirm-form';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { slugBlockLabels, toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { PlaceNotes, settingsNotesFor } from '../../../fixtures/place-notes';
import {
  DeleteTargetDocument,
  TargetSettingsDocument,
  UpdateTargetSlugDocument,
} from '../../../fixtures/queries/target-settings';
import { targetSettingsFor } from '../../../fixtures/target-settings';
import { FixtureShell, useScreenPlace } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Settings';

const states = ['default', 'view only', 'loading', 'couldn’t load', 'not found'] as const;
const dialogs = ['none', 'delete target'] as const;

type DialogName = (typeof dialogs)[number];
type Values = { state: (typeof states)[number]; dialog: DialogName };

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

function Settings({ state, dialog: startDialog }: Values): ReactElement {
  const toasts = useToast();
  const { organization, project, target: placed, shell } = useScreenPlace('target');
  // The shell keeps the address it had, so the page follows a slug it changed itself.
  const [moved, setMoved] = useState<{ from: string; to: string }>();
  const target = moved?.from === placed ? moved.to : placed;
  const selector = { organizationSlug: organization, projectSlug: project, targetSlug: target };
  const data = useAnswer(TargetSettingsDocument, selector)?.organizationBySlug?.projectBySlug
    ?.targetBySlug;
  const text = targetSettingsFor(target);
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [retried, setRetried] = useState(false);
  const [typed, setTyped] = useState<{ for: string; slug: string }>();
  const slug = typed?.for === target ? typed.slug : target;
  const [slugError, setSlugError] = useState<string | undefined>();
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
            notes={
              <PlaceNotes notes={settingsNotesFor('target', { organization, project, target })} />
            }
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

function TargetSettings(props: Values): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Settings {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Target settings, on Page / Article, with the target from nectar: the slug and
 * Delete target, with notes on where the project's and organization's settings and the legacy
 * registry tokens are. Both are sent to nectar and stay until `reset`. `view only` can change
 * nothing: the slug is read-only and Delete says which permission it needs. Delete asks first.
 * Saving the slug `staging` shows the slug turned down.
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
