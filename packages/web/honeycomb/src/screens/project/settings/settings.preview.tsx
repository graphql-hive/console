import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, Dialog, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import { GitHubChecksBlock } from '../../../components/blocks/settings/github-checks-block';
import { SettingsActionBlock } from '../../../components/blocks/settings/settings-action-block';
import { SlugBlock } from '../../../components/blocks/settings/slug-block';
import { ConfirmForm } from '../../../components/forms/confirm-form/confirm-form';
import { NotHere } from '../../../components/layouts/not-here/not-here';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { Stack } from '../../../components/layouts/stack/stack';
import { slugBlockLabels, toastLabels } from '../../../fixtures/labels';
import { send, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import { projectOverview } from '../../../fixtures/project-overview';
import { githubChecksFor, projectSettingsFor } from '../../../fixtures/project-settings';
import {
  DeleteProjectDocument,
  ProjectSettingsDocument,
  UpdateProjectSlugDocument,
  UseProjectNameInChecksDocument,
} from '../../../fixtures/queries/project-settings';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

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

type Text = ReturnType<typeof projectSettingsFor>;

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
  const { organization, project: placed, shell } = useScreenPlace('project');
  // The shell keeps the address it had, so the page follows a slug it changed itself.
  const [moved, setMoved] = useState<{ from: string; to: string }>();
  const project = moved?.from === placed ? moved.to : placed;
  const asked = useAnswer(ProjectSettingsDocument, {
    organizationSlug: organization,
    projectSlug: project,
  })?.organizationBySlug;
  const data = asked?.projectBySlug;
  const text = projectSettingsFor(project, organization, data?.targets.edges.length);
  const checks = githubChecksFor(project, organization);
  const [dialog, setDialog] = useState<DialogName>(startDialog);
  const [retried, setRetried] = useState(false);
  const [typed, setTyped] = useState<{ for: string; slug: string }>();
  const slug = typed?.for === project ? typed.slug : project;
  const [slugError, setSlugError] = useState<string | undefined>();
  const named = state === 'project name on' || data?.isProjectNameInGitHubCheckEnabled === true;
  const loading = state === 'loading';
  const viewOnly = state === 'view only' || data?.viewerCanModifySettings === false;
  const canDelete = !viewOnly && state !== 'can’t delete' && data?.viewerCanDelete !== false;
  const close = () => setDialog('none');
  const reference = { bySelector: { organizationSlug: organization, projectSlug: project } };

  // Figma draws no rejected slug or saved feedback: stand-ins, as on organization Settings.
  const save = () => {
    const refused = send(UpdateProjectSlugDocument, { input: { project: reference, slug } });
    setSlugError(refused);
    if (!refused) {
      setMoved({ from: placed, to: slug });
      toasts.add({ tone: 'success', title: text.slugSaved });
    }
  };

  const useName = () => {
    close();
    const refused = send(UseProjectNameInChecksDocument, {
      input: { organizationSlug: organization, projectSlug: project },
    });
    toasts.add(
      refused ? { tone: 'danger', title: refused } : { tone: 'success', title: text.useName.done },
    );
  };

  return (
    <FixtureShell scope="project" {...shell} startOn={{ section: 'Settings' }}>
      {({ toolbar }) =>
        state === 'not found' || (!data && !loading) ? (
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
                    setTyped({ for: project, slug: next });
                    setSlugError(undefined);
                  }}
                  onSave={save}
                  error={slugError}
                  labels={slugBlockLabels.project}
                />
                <GitHubChecksBlock
                  state={
                    loading
                      ? 'loading'
                      : state === 'github not connected' || asked?.hasGitHubIntegration === false
                        ? 'not-connected'
                        : named
                          ? 'on'
                          : viewOnly
                            ? 'view-only'
                            : 'connected'
                  }
                  names={checks.names}
                  onUse={() => setDialog('use the project name')}
                  link={{
                    label: checks.link,
                    href: '#organization-settings',
                    ...organizationSettingsLink,
                  }}
                  labels={checks.labels}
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
                    text={text}
                    onClose={close}
                    onDone={() => {
                      close();
                      const refused = send(DeleteProjectDocument, {
                        input: { project: reference },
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

export function ProjectSettings(props: Props): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Settings {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Project settings, on Page / Article, with the project from nectar: the slug,
 * how the project's checks are named on GitHub, and Delete project. All three are sent to nectar
 * and stay until `reset`. `view only` has neither permission; `can’t delete` can change the
 * settings but not delete. Use the project name asks first and can't be undone. Saving another
 * project's slug, such as `inventory`, shows the slug turned down.
 */
export const ProjectSettingsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    dialog: { type: 'radio', options: dialogs, default: 'none' },
    ...sessionControls,
  }),
  render: ({ state, dialog, ...session }) => (
    <Session {...session}>
      <ProjectSettings key={`${state} ${dialog}`} state={state} dialog={dialog} />
    </Session>
  ),
});
