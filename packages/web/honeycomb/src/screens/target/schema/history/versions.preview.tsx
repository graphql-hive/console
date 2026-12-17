import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, CodeBlock, useCopied } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../../components/blocks/block/block';
import { VersionsBlock } from '../../../../components/blocks/history/versions-block';
import { StatGroup } from '../../../../components/blocks/stat-group/stat-group';
import { FilterMenu } from '../../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../../components/filters/filter-panel/filter-panel';
import type { FilterChipProps } from '../../../../components/filters/filter-row/filter-row';
import { EmptyState } from '../../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import { history, versionsBlockLabels } from '../../../../fixtures/history';
import { clearLabel, filterRowLabels } from '../../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../../fixtures/nectar';
import { timeAgo } from '../../../../fixtures/queries/format';
import {
  SchemaVersionsDocument,
  toHistoryRows,
  toLiveStats,
} from '../../../../fixtures/queries/schema-history';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/History/Versions';

const states = [
  'default',
  'filtered',
  'nothing matches',
  'no versions yet',
  'loading',
  'couldn’t load',
] as const;

type Props = {
  state: (typeof states)[number];
  project: SchemaProject;
  /** Where a version's row goes, by its id. */
  versionLink?: (id: string) => FixtureLink;
  /** Opens a version from a button, by its id. */
  onVersionOpen?: (id: string) => void;
};

const text = history;
const docsLink = { kind: 'external', target: '_blank', rel: 'noreferrer', ...text.docs } as const;

const page = 10;

export function Versions({ state, project, versionLink, onVersionOpen }: Props): ReactElement {
  const place = useScreenPlace('target');
  const [first, setFirst] = useState(page);
  const target = useAnswer(SchemaVersionsDocument, {
    target: {
      bySelector: {
        organizationSlug: place.organization,
        projectSlug: place.project,
        targetSlug: place.target,
      },
    },
    first,
  })?.target;
  // The project control only says what kind of project it is where nectar has no such target.
  const monolith = target ? target.project.type === 'SINGLE' : project === 'monolith';
  const all = toHistoryRows(target, nectar.now);
  const touched = [...new Set(all.flatMap(row => row.subgraphs))].sort();
  const [subgraph, setSubgraph] = useState(
    state === 'filtered' || state === 'nothing matches' ? (touched[0] ?? 'all') : 'all',
  );
  // Nothing matches: a subgraph nobody published is asked for, as the list can't have it.
  const [onlyChanges, setOnlyChanges] = useState(state === 'nothing matches');
  const [nobodys, setNobodys] = useState(state === 'nothing matches');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chipOpen, setChipOpen] = useState(false);
  const [retried, setRetried] = useState(false);
  const [copied, markCopied] = useCopied(1500);

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const kind = monolith ? 'monolith' : 'federation';
  const live = all.find(row => row.status.label === 'Live');
  const newest = all[0];
  // The newest publish didn't compose, so an older version is the one gateways get.
  const latestFailed = newest !== undefined && !newest.composes;
  const lede = text.heads[kind].lede;
  const head = loading
    ? text.heads.loading
    : failed
      ? text.heads.couldntLoad
      : !live
        ? { title: text.heads.noneLive, lede }
        : latestFailed
          ? { title: text.heads.stillLive(live.version), lede }
          : { title: text.heads.liveSince(live.version, live.when), lede };

  const link = (id: string) => versionLink?.(id) ?? { href: '#' };
  const filtered = subgraph !== 'all' || onlyChanges;
  const shown = nobodys
    ? []
    : all.filter(
        row =>
          (subgraph === 'all' || row.subgraphs.includes(subgraph)) && (!onlyChanges || row.changed),
      );
  const clear = () => {
    setSubgraph('all');
    setOnlyChanges(false);
    setNobodys(false);
  };
  const more = target?.schemaVersions.pageInfo.hasNextPage === true;
  const none = state === 'no versions yet' || (target != null && all.length === 0);
  const missing = target === null;

  const subgraphPanel = (
    <FilterPanel
      kind="single"
      label={text.filters.subgraph}
      options={[
        { value: 'all', label: 'All subgraphs' },
        ...touched.map(name => ({ value: name, label: name })),
      ]}
      search={{
        label: text.filters.search,
        placeholder: text.filters.search,
        clearLabel,
      }}
      empty={text.filters.empty}
      value={subgraph}
      onValueChange={value => {
        setSubgraph(value);
        setNobodys(false);
        setMenuOpen(false);
        setChipOpen(false);
      }}
    />
  );
  const chips: FilterChipProps[] =
    subgraph === 'all'
      ? []
      : [
          {
            id: 'subgraph',
            name: text.filters.subgraph,
            icon: 'package',
            value: subgraph,
            onRemove: () => setSubgraph('all'),
            panel: { open: chipOpen, onOpenChange: setChipOpen, content: subgraphPanel },
          },
        ];

  const command = text.commandFor(kind, `${place.organization}/${place.project}/${place.target}`);

  return (
    <FixtureShell scope="target" {...place.shell} startOn={{ section: 'Schema', page: 'History' }}>
      {({ toolbar }) =>
        none ? (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.empty.title}
              docsLink={{ label: String(text.docs.children), href: text.docs.href }}
              setUp={
                <CodeBlock
                  fileName={text.empty.fileName}
                  lines={[command]}
                  copy={{
                    label: copied ? text.empty.copied : text.empty.copy,
                    onClick: () => {
                      void navigator.clipboard?.writeText(command);
                      markCopied(true);
                    },
                  }}
                />
              }
            >
              {text.empty[kind]}
            </EmptyState>
          </PageWide>
        ) : (
          <PageWide
            toolbar={toolbar}
            head={
              <>
                <PageHead
                  titleKind={failed || missing ? 'name' : 'statement'}
                  title={head.title}
                  lede={head.lede}
                  docsLink={failed ? undefined : docsLink}
                />
                {latestFailed && !monolith && !loading && !failed ? (
                  <Banner
                    tone="danger"
                    lead={text.latestFailed.lead}
                    action={{
                      label: text.latestFailed.action,
                      onClick: () => onVersionOpen?.(newest.id),
                    }}
                  >
                    {text.latestFailedFor(
                      newest.author,
                      newest.subgraphs.join(', ') || 'a schema',
                      timeAgo(
                        target?.schemaVersions.edges[0]?.node.date ?? nectar.now.toISOString(),
                        nectar.now,
                      ),
                      String(newest.changes),
                      live?.version,
                    )}
                  </Banner>
                ) : null}
              </>
            }
          >
            {failed || missing || (!loading && !live) ? null : (
              <Block
                variant="tray"
                label={text.liveNow.title}
                link={{ children: text.liveNow.link, ...link(live?.id ?? '') }}
                loading={loading}
                skeleton="stat"
              >
                <StatGroup items={toLiveStats(target, all, nectar.now)} />
              </Block>
            )}
            <VersionsBlock
              // Nectar has no such target in this organization.
              state={loading ? 'loading' : failed || missing ? 'error' : 'list'}
              versions={shown.map(row => ({ ...row, ...link(row.id) }))}
              filter={
                monolith || failed
                  ? undefined
                  : {
                      labels: filterRowLabels,
                      menu: {
                        kind: 'menu',
                        open: menuOpen,
                        onOpenChange: setMenuOpen,
                        content: (
                          <FilterMenu
                            label={filterRowLabels.row}
                            items={[
                              {
                                id: 'subgraph',
                                label: text.filters.subgraph,
                                panel: subgraphPanel,
                              },
                              { type: 'divider' },
                              {
                                type: 'toggle',
                                id: 'changes',
                                label: text.filters.onlyChanges,
                                checked: onlyChanges,
                                onCheckedChange: setOnlyChanges,
                              },
                            ]}
                          />
                        ),
                      },
                      filters: chips,
                    }
              }
              showing={
                filtered
                  ? undefined
                  : more
                    ? text.showing.latest(shown.length)
                    : text.showing.all(shown.length)
              }
              onLoadMore={filtered || !more ? undefined : () => setFirst(count => count + page)}
              empty={{
                message: text.nothingMatches.message,
                action: { label: text.nothingMatches.action, onClick: clear },
              }}
              onRetry={() => setRetried(true)}
              labels={versionsBlockLabels}
            />
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screen / History, on Page / Wide, with nectar's versions of the target the shell is in:
 * what is live now in a tray, then every version. The Subgraph filter and Only with changes
 * narrow the list, Load more asks for older versions, and a Monolith target has no filter.
 * storefront-api / development has a latest publish that didn't compose.
 */
export const HistoryVersionsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
    ...sessionControls,
  }),
  render: ({ state, project, ...session }) => (
    <Session {...session}>
      <Versions key={`${state}-${project}`} state={state} project={project} />
    </Session>
  ),
});
