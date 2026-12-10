import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import {
  ProjectTargets,
  type ProjectTarget,
} from '../../../components/blocks/project-targets/project-targets';
import { MarginNote } from '../../../components/layouts/margin-note/margin-note';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageArticle } from '../../../components/layouts/page/page';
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
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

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
type Values = { state: State; view: 'list' | 'grid' };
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

export function ProjectOverview({
  state,
  view: startView,
  rowLink,
  onOpenComposition,
}: Values & {
  rowLink?: (id: string) => FixtureLink;
  onOpenComposition?: () => void;
}): ReactElement {
  const [view, setView] = useState(startView);
  const [search, setSearch] = useState(state === 'nothing matches' ? 'prevew' : '');
  const [sort, setSort] = useState<keyof typeof sortedBy>('published');
  const [shown, setShown] = useState(page);
  const [retried, setRetried] = useState(false);

  const kind = kinds[state] ?? 'federation';
  const all = state === 'many' ? projectTargetsMany : rows[kind];
  const failed = state === 'couldn’t load' && !retried;
  const loading = state === 'loading';
  const head = text.heads[kind];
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
      action={
        state === 'view only'
          ? {
              label: text.newTarget,
              disabled: true,
              disabledReason: text.noPermission,
              onClick: () => {},
            }
          : // Create target opens under this action once that form is built.
            { label: text.newTarget, onClick: () => {} }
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

/**
 * Figma's Screen / Project overview, on Page / Article: the project's targets as a table or as
 * cards, with notes beside them. `state` picks the kind of project; search, sort, the view toggle
 * and Load more work from there. `new project` is the overview a project lands on once created.
 */
export const ProjectOverviewScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'radio', options: states, default: 'default' },
    view: { type: 'radio', options: ['list', 'grid'], default: 'list' },
  }),
  render: values => <ProjectOverview key={`${values.state} ${values.view}`} {...values} />,
});
