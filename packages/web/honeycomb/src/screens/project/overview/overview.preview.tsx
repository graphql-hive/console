import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, ToastProvider, useToast } from '@graphql-hive/honeycomb-primitives';
import {
  ProjectTargets,
  type ProjectTarget,
} from '../../../components/blocks/project-targets/project-targets';
import { CreateTargetForm } from '../../../components/forms/create-target-form/create-target-form';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
import { toastLabels } from '../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  projectOverview,
  projectTargets,
  projectTargetsLabels,
  projectTargetsMany,
  projectTargetsMonolith,
  projectTargetsNew,
  projectTargetsSort,
  projectTargetsStitching,
} from '../../../fixtures/project-overview';
import { lastWeek } from '../../../fixtures/queries/format';
import {
  createTarget,
  projectKindOf,
  ProjectOverviewDocument,
  toProjectTargets,
} from '../../../fixtures/queries/project-overview';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Project/Overview';

const states = [
  'default',
  'many',
  'monolith',
  'stitching',
  'new project',
  'nothing matches',
  'legacy v1',
  'view only',
  'loading',
  'couldn’t load',
] as const;

type State = (typeof states)[number];
const formStates = ['empty', 'filled', 'slug error', 'failed', 'submitting'] as const;

type FormState = (typeof formStates)[number];
type Values = {
  state: State;
  view: 'list' | 'grid';
  form?: 'closed' | 'open';
  formState?: FormState;
};
type Kind = keyof typeof projectOverview.heads;

const text = projectOverview;
const page = 12;

const kinds: Partial<Record<State, Kind>> = {
  monolith: 'monolith',
  stitching: 'stitching',
  'new project': 'new',
};

const rows: Record<Kind, readonly ProjectTarget[]> = {
  federation: projectTargets,
  monolith: projectTargetsMonolith,
  stitching: projectTargetsStitching,
  new: projectTargetsNew,
};

const count = (requests: string) => {
  const unit = { K: 1e3, M: 1e6 }[requests.slice(-1)];
  return unit ? Number(requests.slice(0, -1)) * unit : Number(requests);
};

const sortedBy = {
  published: { column: 'published', direction: 'desc' },
  requests: { column: 'requests', direction: 'desc' },
  name: { column: 'target', direction: 'asc' },
} as const;

export function Overview({
  state,
  view: startView,
  form = 'closed',
  formState = 'empty',
  rowLink,
  onOpenComposition,
  onCreated,
}: Values & {
  rowLink?: (id: string) => FixtureLink;
  /** After a target is created: the app opens it. */
  onCreated?: (slug: string) => void;
  onOpenComposition?: () => void;
}): ReactElement {
  const { organization, project: projectSlug, shell } = useScreenPlace('project');
  const asked = useAnswer(ProjectOverviewDocument, {
    organizationSlug: organization,
    projectSlug,
    period: lastWeek(nectar.now),
  });
  const project = asked?.organizationBySlug?.projectBySlug;
  // These states are Figma's frames of other projects. Every other state is nectar's project.
  const drawn = state === 'many' || kinds[state] !== undefined;
  const [view, setView] = useState(startView);
  const [search, setSearch] = useState(state === 'nothing matches' ? 'prevew' : '');
  const [sort, setSort] = useState<keyof typeof sortedBy>('published');
  const [shown, setShown] = useState(page);
  const [retried, setRetried] = useState(false);
  const toasts = useToast();
  const [open, setOpen] = useState(form === 'open');
  const [slug, setSlug] = useState(
    formState === 'empty' ? '' : formState === 'slug error' ? 'production' : 'staging',
  );
  const [sending, setSending] = useState(formState === 'submitting');
  const [refused, setRefused] = useState(formState === 'slug error');
  const [broken, setBroken] = useState(formState === 'failed');
  const [created, setCreated] = useState<ProjectTarget[]>([]);
  // What nectar said about the slug, in place of the drawn wording.
  const [refusal, setRefusal] = useState<string>();

  const kind = kinds[state] ?? (project ? projectKindOf[project.type] : 'federation');
  const all = drawn
    ? [...created, ...(state === 'many' ? projectTargetsMany : rows[kind])]
    : toProjectTargets(asked, nectar.now);
  const viewOnly = state === 'view only' || (!drawn && project?.viewerCanCreateTarget === false);

  const landed = (name: string) => {
    setSending(false);
    setOpen(false);
    setSlug('');
    toasts.add({
      tone: 'success',
      title: text.createTarget.created,
      description: text.createTarget.createdDescription(name),
    });
    onCreated?.(name);
  };

  const create = () => {
    const name = slug.trim();
    if (!drawn) {
      const why = createTarget(organization, projectSlug, name);
      if (why) {
        setRefusal(why);
        setRefused(true);
      } else {
        landed(name);
      }
      return;
    }
    if (all.some(target => target.name === name)) {
      setRefused(true);
      return;
    }
    setBroken(false);
    setSending(true);
    window.setTimeout(() => {
      // The app opens the new target. Here it joins the list.
      setCreated(now => [{ ...projectTargetsNew[0]!, id: name, name }, ...now]);
      landed(name);
    }, 900);
  };
  // A project nectar doesn't have, as in another organization, is one that couldn't load.
  const failed = (state === 'couldn’t load' && !retried) || (!drawn && !project);
  const loading = state === 'loading';
  const head = drawn ? text.heads[kind] : { ...text.heads[kind], title: projectSlug };
  // The fixtures are in the order they were published, latest first.
  const matches = all
    .filter(target => target.name.includes(search.trim().toLowerCase()))
    .map((target, index) => ({ target, index }))
    .sort((a, b) =>
      sort === 'requests'
        ? count(b.target.requests) - count(a.target.requests)
        : sort === 'name'
          ? a.target.name.localeCompare(b.target.name)
          : a.index - b.index,
    )
    .map(({ target }) => ({ ...target, ...rowLink?.(target.id) }));
  const visible = matches.slice(0, shown);

  return (
    <FixtureShell
      scope="project"
      {...shell}
      action={
        viewOnly
          ? {
              label: text.newTarget,
              disabled: true,
              disabledReason: text.noPermission,
              onClick: () => {},
            }
          : {
              label: text.newTarget,
              form: {
                label: text.createTarget.labels.title,
                open,
                onOpenChange: setOpen,
                content: (
                  <CreateTargetForm
                    value={slug}
                    onValueChange={value => {
                      setSlug(value);
                      setRefused(false);
                      setRefusal(undefined);
                    }}
                    slugError={refused ? (refusal ?? text.createTarget.taken) : undefined}
                    error={broken ? text.createTarget.failed : undefined}
                    busy={sending}
                    valid={/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug.trim())}
                    onSubmit={create}
                    onCancel={() => setOpen(false)}
                    labels={text.createTarget.labels}
                  />
                ),
              },
            }
      }
    >
      {({ toolbar }) => (
        <PageArticle
          toolbar={toolbar}
          head={
            <>
              <PageHead
                titleKind="name"
                overline={text.overline}
                title={head.title}
                lede={failed ? undefined : head.lede(all.length)}
                loading={loading}
              />
              {state === 'legacy v1' ? (
                <Banner
                  tone="warning"
                  action={{ label: text.legacy.action, onClick: () => onOpenComposition?.() }}
                >
                  {text.legacy.text}
                </Banner>
              ) : null}
            </>
          }
          notes={
            loading || failed
              ? undefined
              : text.notes[kind].map(note => (
                  <MarginNote key={note.title} tone={note.tone} title={note.title} link={note.link}>
                    {note.body}
                  </MarginNote>
                ))
          }
        >
          <ProjectTargets
            view={view}
            onViewChange={setView}
            state={loading ? 'loading' : failed ? 'error' : 'populated'}
            targets={visible}
            showUnits={kind === 'federation' || kind === 'stitching'}
            search={search}
            onSearchChange={setSearch}
            sort={sort}
            onSortChange={value => setSort(value as keyof typeof sortedBy)}
            sortOptions={projectTargetsSort}
            sortedBy={sortedBy[sort]}
            count={matches.length > page ? text.showing(visible.length, matches.length) : undefined}
            onLoadMore={matches.length > visible.length ? () => setShown(shown + page) : undefined}
            onRetry={() => setRetried(true)}
            labels={projectTargetsLabels[kind === 'stitching' ? 'services' : 'subgraphs']}
          />
        </PageArticle>
      )}
    </FixtureShell>
  );
}

export function ProjectOverview(props: Parameters<typeof Overview>[0]): ReactElement {
  return (
    <ToastProvider labels={toastLabels}>
      <Overview {...props} />
    </ToastProvider>
  );
}

/**
 * Figma's Screen / Project overview, on Page / Article: the project's targets as a table or as
 * cards, with notes beside them. The targets are nectar's for the project the shell is in, and
 * Create target under New target makes one there. `many`, `monolith`, `stitching` and `new project`
 * are Figma's frames of other projects, on drawn rows; search, sort, the view toggle and Load more
 * work in every state. The Navigator's inventory and search are a real Monolith and a real
 * stitched project.
 */
export const ProjectOverviewScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    view: { type: 'radio', options: ['list', 'grid'], default: 'list' },
    form: { type: 'radio', options: ['closed', 'open'], default: 'closed' },
    formState: { type: 'radio', options: formStates, default: 'empty' },
    ...sessionControls,
  }),
  render: ({ viewAs, reset, ...values }) => (
    <Session viewAs={viewAs} reset={reset}>
      <ProjectOverview key={Object.values(values).join(' ')} {...values} />
    </Session>
  ),
});
