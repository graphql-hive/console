import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { GitHubChecksBlock } from '../../../components/blocks/settings/github-checks-block';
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
import { projectOverview } from '../../../fixtures/project-overview';
import { githubChecks, projectSettings } from '../../../fixtures/project-settings';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Project/Settings';

const states = [
  'default',
  'project name on',
  'github not connected',
  'view only',
  'can’t delete',
  'loading',
  'couldn’t load',
  'not found',
  'legacy v1',
] as const;
const dialogs = ['none', 'use the project name', 'delete project'] as const;

type DialogName = (typeof dialogs)[number];
type Values = { state: (typeof states)[number]; dialog: DialogName };

type Props = Values & {
  organizationSettingsLink?: FixtureLink;
  onOpenComposition?: () => void;
  onOpenProjects?: () => void;
  /** After the project is deleted: the app goes to the organization's Projects page. */
  onDeleted?: () => void;
};

const text = projectSettings;
// Stands in for the API turning a slug down: another project in the fixtures has this one.
const taken = 'storefront-api';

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
        expected: text.project,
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
  organizationSettingsLink,
  onOpenComposition,
  onOpenProjects,
  onDeleted,
}: Props): ReactElement {
  const toasts = useToast();
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [retried, setRetried] = useState(false);
  const [slug, setSlug] = useState(text.project);
  const [saving, setSaving] = useState(false);
  const [slugError, setSlugError] = useState<string | undefined>();
  const [named, setNamed] = useState(state === 'project name on');
  const [naming, setNaming] = useState(false);
  const loading = state === 'loading';
  const viewOnly = state === 'view only';
  const canDelete = !viewOnly && state !== 'can’t delete';
  const close = () => setDialog('none');

  // Figma draws no saving, rejected slug or saved feedback: stand-ins, as on organization Settings.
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

  const useName = () => {
    close();
    setNaming(true);
    setTimeout(() => {
      setNaming(false);
      setNamed(true);
      toasts.add({ tone: 'success', title: text.useName.done });
    }, 900);
  };

  return (
    <FixtureShell scope="project" startOn={{ section: 'Settings' }}>
      {({ toolbar }) =>
        state === 'not found' ? (
          <PageArticle toolbar={toolbar}>
            <NotHere
              title={text.notFound.title}
              lede={text.notFound.lede}
              actions={[{ label: text.notFound.action, onClick: () => onOpenProjects?.() }]}
            />
          </PageArticle>
        ) : (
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
                  labels={slugBlockLabels.project}
                />
                <GitHubChecksBlock
                  state={
                    loading
                      ? 'loading'
                      : state === 'github not connected'
                        ? 'not-connected'
                        : named
                          ? 'on'
                          : viewOnly
                            ? 'view-only'
                            : 'connected'
                  }
                  names={githubChecks.names}
                  busy={naming}
                  onUse={() => setDialog('use the project name')}
                  link={{
                    label: githubChecks.link,
                    href: '#organization-settings',
                    ...organizationSettingsLink,
                  }}
                  labels={githubChecks.labels}
                />
                <SettingsActionBlock
                  label={text.delete.label}
                  description={canDelete ? text.delete.description : text.delete.noPermission}
                  actions={[
                    {
                      label: text.delete.submit,
                      variant: 'danger',
                      disabled: loading || !canDelete,
                      onClick: () => setDialog('delete project'),
                    },
                  ]}
                />
              </Stack>
            )}
            <Dialog
              open={dialog === 'use the project name'}
              alert
              onOpenChange={next => (next ? undefined : close())}
              title={text.useName.title}
              actions={[
                { label: text.cancel, variant: 'secondary', onClick: close },
                { label: text.useName.submit, variant: 'primary', onClick: useName },
              ]}
            >
              {text.useName.body}
            </Dialog>
            <Dialog
              open={dialog === 'delete project'}
              alert
              onOpenChange={next => (next ? undefined : close())}
              title={text.delete.title}
              content={
                dialog === 'delete project' ? (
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

export function ProjectSettings(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Settings {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Project settings, on Page / Article: the slug, how the project's checks are
 * named on GitHub, and Delete project. `view only` has neither permission; `can’t delete` can
 * change the settings but not delete. Use the project name asks first and can't be undone. Saving
 * the slug `storefront-api` shows the slug turned down.
 */
export const ProjectSettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
  }),
  render: values => <ProjectSettings key={`${values.state} ${values.dialog}`} {...values} />,
});
