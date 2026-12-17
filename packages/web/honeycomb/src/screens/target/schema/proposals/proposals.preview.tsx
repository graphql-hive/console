import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../../components/blocks/block/block';
import { ProposalsBlock } from '../../../../components/blocks/proposals/proposals-block';
import { StatGroup } from '../../../../components/blocks/stat-group/stat-group';
import { FilterMenu } from '../../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../../components/filters/filter-panel/filter-panel';
import type { FilterChipProps } from '../../../../components/filters/filter-row/filter-row';
import { EmptyState } from '../../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { filterRowLabels } from '../../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import {
  activeStages,
  proposals,
  proposalsBlockLabels,
  proposalStageOptions,
  proposalStages,
  stageStatus,
} from '../../../../fixtures/proposals';
import {
  proposalsHead,
  SchemaProposalsDocument,
  toProposalRows,
  toStageStats,
} from '../../../../fixtures/queries/proposals';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/Proposals/Proposals';

const states = [
  'default',
  'all stages',
  'one filter on',
  'nothing matches',
  'view only',
  'no proposals yet',
  'loading',
  'couldn’t load',
] as const;

type Props = {
  state: (typeof states)[number];
  project: SchemaProject;
  /** Where a proposal's row goes, by its id. */
  proposalLink?: (id: string) => FixtureLink;
  /** Propose a change: the app opens the editor. */
  onPropose?: () => void;
};

const text = proposals;
const docsLink = { kind: 'external', target: '_blank', rel: 'noreferrer', ...text.docs } as const;

const page = 10;

export function Proposals({ state, project, proposalLink, onPropose }: Props): ReactElement {
  const place = useScreenPlace('target');
  // Every proposal at once: the stage counts are of all of them.
  const everything = toProposalRows(
    useAnswer(SchemaProposalsDocument, {
      input: {
        target: {
          bySelector: {
            organizationSlug: place.organization,
            projectSlug: place.project,
            targetSlug: place.target,
          },
        },
      },
      first: 200,
    }),
    nectar.now,
  );
  const [stages, setStages] = useState<string[]>(
    state === 'all stages'
      ? [...proposalStages]
      : state === 'one filter on'
        ? ['review']
        : state === 'nothing matches'
          ? ['canceled']
          : [],
  );
  const names = [...new Set(everything.map(row => row.author))].sort();
  // Nothing matches: someone with no canceled proposal, as Figma draws.
  const [authors, setAuthors] = useState<string[]>(() => {
    const none = names.find(
      name => !everything.some(row => row.author === name && row.stage === 'canceled'),
    );
    return state === 'nothing matches' && none ? [none] : [];
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [first, setFirst] = useState(page);
  const [retried, setRetried] = useState(false);

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const viewOnly = state === 'view only';
  const propose = () => onPropose?.();

  const active = everything.filter(row => activeStages.includes(row.stage));
  // Without a Stage filter the list is the active stages only.
  const staged =
    stages.length === 0 ? active : everything.filter(row => stages.includes(row.stage));
  const matching = staged.filter(row => authors.length === 0 || authors.includes(row.author));
  const closed = stages.some(stage => !activeStages.includes(stage as never));
  const older = !closed || matching.length <= first;
  const shown = closed ? matching.slice(0, first) : matching;
  const clear = () => {
    setStages([]);
    setAuthors([]);
  };

  const stagePanel = (
    <FilterPanel
      kind="items"
      label={text.filters.stage}
      options={proposalStageOptions}
      empty={text.filters.empty}
      value={stages}
      onValueChange={setStages}
    />
  );
  // Figma draws no Author panel: the same checklist stands in.
  const authorPanel = (
    <FilterPanel
      kind="items"
      label={text.filters.author}
      options={names.map(name => ({ value: name, label: name }))}
      empty={text.filters.empty}
      value={authors}
      onValueChange={setAuthors}
    />
  );
  const chips: FilterChipProps[] = [
    ...(stages.length > 0
      ? [
          {
            id: 'stage',
            name: text.filters.stage,
            value:
              stages.length === proposalStages.length
                ? text.filters.allStages
                : stages.length === 1
                  ? stageStatus[stages[0] as keyof typeof stageStatus].label
                  : text.filters.stages(stages.length),
            onRemove: () => setStages([]),
            panel: { content: stagePanel },
          },
        ]
      : []),
    ...(authors.length > 0
      ? [
          {
            id: 'author',
            name: text.filters.author,
            value: authors.length === 1 ? authors[0] : text.filters.authors(authors.length),
            onRemove: () => setAuthors([]),
            panel: { content: authorPanel },
          },
        ]
      : []),
  ];

  const showing = closed
    ? older
      ? text.showing.all(shown.length)
      : text.showing.latest(shown.length)
    : shown.length === active.length
      ? text.showing.active(shown.length)
      : text.showing.activeOf(shown.length, active.length);

  return (
    <FixtureShell
      scope="target"
      {...place.shell}
      startOn={{ section: 'Schema', page: 'Proposals' }}
      action={
        failed
          ? undefined
          : viewOnly
            ? {
                label: text.propose,
                disabled: true,
                disabledReason: text.noPermission,
                onClick: () => {},
              }
            : { label: text.propose, onClick: propose }
      }
    >
      {({ toolbar }) =>
        state === 'no proposals yet' || everything.length === 0 ? (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.empty.title}
              action={{ label: text.propose, onClick: propose }}
              docsLink={{ label: text.docs.children, href: text.docs.href }}
            >
              {text.empty.body}
            </EmptyState>
          </PageWide>
        ) : failed ? (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind="statement"
                title={text.failed.title}
                lede={text.failed.lede}
                docsLink={{
                  kind: 'internal',
                  children: text.failed.retry,
                  href: '#',
                  onClick: event => {
                    event.preventDefault();
                    setRetried(true);
                  },
                }}
              />
            }
          >
            {null}
          </PageWide>
        ) : (
          <PageWide
            toolbar={toolbar}
            head={
              <>
                <PageHead
                  titleKind="statement"
                  title={loading ? text.loadingTitle : proposalsHead(everything)}
                  lede={text.head.lede}
                  docsLink={docsLink}
                />
                {viewOnly ? <Banner tone="info">{text.viewOnly}</Banner> : null}
              </>
            }
          >
            <Block variant="panel" label={text.byStage} loading={loading} skeleton="stat">
              <StatGroup items={toStageStats(everything)} />
            </Block>
            <ProposalsBlock
              state={loading ? 'loading' : 'list'}
              proposals={shown.map(row => ({
                ...row,
                stage: stageStatus[row.stage],
                href: '#',
                ...proposalLink?.(row.id),
              }))}
              filter={{
                labels: filterRowLabels,
                count: chips.length > 0 ? chips.length : undefined,
                menu: {
                  kind: 'menu',
                  open: menuOpen,
                  onOpenChange: setMenuOpen,
                  content: (
                    <FilterMenu
                      label={filterRowLabels.row}
                      items={[
                        { id: 'stage', label: text.filters.stage, panel: stagePanel },
                        { id: 'author', label: text.filters.author, panel: authorPanel },
                      ]}
                    />
                  ),
                },
                filters: chips,
              }}
              showing={showing}
              onLoadMore={older ? undefined : () => setFirst(count => count + page)}
              empty={{
                message: text.nothingMatches.message,
                action: { label: text.nothingMatches.action, onClick: clear },
              }}
              labels={proposalsBlockLabels(project)}
            />
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Proposals, on Page / Wide, with nectar's proposals for the target the shell is
 * in: the stage counts, then the proposals. Without a Stage filter the list is the active stages;
 * the filter adds Implemented and Canceled, and Load more shows the older ones.
 */
export const ProposalsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    ...sessionControls,
  }),
  render: ({ state, project, ...session }) => (
    <Session {...session}>
      <Proposals key={`${state}-${project}`} state={state} project={project} />
    </Session>
  ),
});
