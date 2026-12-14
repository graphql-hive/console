import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Banner, CodeBlock } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../../components/blocks/block/block';
import { VersionsBlock } from '../../../../components/blocks/history/versions-block';
import { StatGroup } from '../../../../components/blocks/stat-group/stat-group';
import { FilterMenu } from '../../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../../components/filters/filter-panel/filter-panel';
import type { FilterChipProps } from '../../../../components/filters/filter-row/filter-row';
import { EmptyState } from '../../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../../components/layouts/page/page';
import {
  history,
  historyFailedRow,
  historyLiveStats,
  historyMonolithRows,
  historyOlderRows,
  historyRows,
  historySubgraphOptions,
  versionsBlockLabels,
} from '../../../../fixtures/history';
import { clearLabel, filterRowLabels } from '../../../../fixtures/labels';
import { schemaProjects, type SchemaProject } from '../../../../fixtures/schema';
import { FixtureShell, type FixtureLink } from '../../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Schema/History/Versions';

const states = [
  'default',
  'latest didn’t compose',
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

export function Versions({ state, project, versionLink, onVersionOpen }: Props): ReactElement {
  const monolith = project === 'monolith';
  const [subgraph, setSubgraph] = useState(
    state === 'filtered' ? 'inventory' : state === 'nothing matches' ? 'orders' : 'all',
  );
  // Figma's nothing-matches frame: the one version that touched orders changed no schema.
  const [onlyChanges, setOnlyChanges] = useState(state === 'nothing matches');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chipOpen, setChipOpen] = useState(false);
  const [older, setOlder] = useState(false);
  const [retried, setRetried] = useState(false);
  const [copied, setCopied] = useState(false);

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const latestFailed = state === 'latest didn’t compose';
  const kind = monolith ? 'monolith' : 'federation';
  const head = loading
    ? text.heads.loading
    : failed
      ? text.heads.couldntLoad
      : latestFailed
        ? text.heads.failed
        : text.heads[kind];

  const link = (id: string) => versionLink?.(id) ?? { href: '#' };
  const all = monolith
    ? historyMonolithRows
    : [
        ...(latestFailed ? [historyFailedRow] : []),
        ...historyRows,
        ...(older ? historyOlderRows : []),
      ];
  const filtered = subgraph !== 'all' || onlyChanges;
  const shown = all.filter(
    row =>
      (subgraph === 'all' || row.subgraphs.includes(subgraph)) && (!onlyChanges || row.changed),
  );
  const clear = () => {
    setSubgraph('all');
    setOnlyChanges(false);
  };

  const subgraphPanel = (
    <FilterPanel
      kind="single"
      label={text.filters.subgraph}
      options={historySubgraphOptions}
      search={{
        label: text.filters.search,
        placeholder: text.filters.search,
        clearLabel,
      }}
      empty={text.filters.empty}
      value={subgraph}
      onValueChange={value => {
        setSubgraph(value);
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

  const command = text.empty.command[kind];

  return (
    <FixtureShell scope="target" startOn={{ section: 'Schema', page: 'History' }}>
      {({ toolbar }) =>
        state === 'no versions yet' ? (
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
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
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
                  titleKind={failed ? 'name' : 'statement'}
                  title={head.title}
                  lede={head.lede}
                  docsLink={failed ? undefined : docsLink}
                />
                {latestFailed && !monolith ? (
                  <Banner
                    tone="danger"
                    lead={text.latestFailed.lead}
                    action={{
                      label: text.latestFailed.action,
                      onClick: () => onVersionOpen?.(historyFailedRow.id),
                    }}
                  >
                    {text.latestFailed.text}
                  </Banner>
                ) : null}
              </>
            }
          >
            {failed ? null : (
              <Block
                variant="tray"
                label={text.liveNow.title}
                link={{ children: text.liveNow.link, ...link(all[latestFailed ? 1 : 0]!.id) }}
                loading={loading}
                skeleton="stat"
              >
                <StatGroup items={historyLiveStats[kind]} />
              </Block>
            )}
            <VersionsBlock
              state={loading ? 'loading' : failed ? 'error' : 'list'}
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
                  : monolith || older
                    ? text.showing.all(shown.length)
                    : text.showing.latest(shown.length)
              }
              onLoadMore={filtered || monolith || older ? undefined : () => setOlder(true)}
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
 * Figma's Screen / History, on Page / Wide: what is live now in a tray, then every version. The
 * Subgraph filter and Only with changes narrow the list, Load more adds the older versions, and a
 * Monolith target has no filter.
 */
export const HistoryVersionsScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: schemaProjects, default: 'federation' },
  }),
  render: values => <Versions key={`${values.state}-${values.project}`} {...values} />,
});
