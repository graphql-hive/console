import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { CodeBlock, useCopied } from '@graphql-hive/honeycomb-primitives';
import { Block } from '../../../components/blocks/block/block';
import { ChecksBlock } from '../../../components/blocks/checks/checks-block';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { FilterPanel } from '../../../components/filters/filter-panel/filter-panel';
import type { FilterChipProps } from '../../../components/filters/filter-row/filter-row';
import { EmptyState } from '../../../components/layouts/empty-state/empty-state';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { clearLabel, filterRowLabels } from '../../../fixtures/labels';
import { nectar, Session, sessionControls, useAnswer } from '../../../fixtures/nectar';
import {
  checksHead,
  SchemaChecksDocument,
  toCheckRows,
  toCheckRuleStats,
} from '../../../fixtures/queries/checks';
import { checks, checksBlockLabels } from '../../../fixtures/schema-checks';
import { FixtureShell, useScreenPlace, type FixtureLink } from '../../fixture-shell';

export const nav: NavPath = 'Screens/Target/Checks/Checks';

const states = [
  'default',
  'filtered',
  'nothing matches',
  'no checks yet',
  'loading',
  'couldn’t load',
] as const;
const projects = ['federation', 'monolith'] as const;

export type ChecksFilters = {
  /** `failed` is the quick filter. */
  result: 'all' | 'failed';
  /** A subgraph's name, or `all`. */
  subgraph: string;
  onlyChanges: boolean;
};

type Props = {
  state: (typeof states)[number];
  project: (typeof projects)[number];
  /** The filters. With `onFiltersChange` the host holds them, as a router does in the address. */
  filters?: ChecksFilters;
  onFiltersChange?: (filters: ChecksFilters) => void;
  /** Where a check's row goes, by its id. */
  checkLink?: (id: string) => FixtureLink;
  /** Where Check rules goes. */
  rulesLink?: FixtureLink;
};

const text = checks;
const docsLink = { kind: 'external', target: '_blank', rel: 'noreferrer', ...text.docs } as const;
const noFilters: ChecksFilters = { result: 'all', subgraph: 'all', onlyChanges: false };
const page = 20;

export function Checks({
  state,
  project,
  filters: givenFilters,
  onFiltersChange,
  checkLink,
  rulesLink,
}: Props): ReactElement {
  const place = useScreenPlace('target');
  const [first, setFirst] = useState(page);
  const target = useAnswer(SchemaChecksDocument, {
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
  const all = toCheckRows(target, nectar.now);
  const subgraphs = target?.schemaCheckServiceNames ?? [];
  const [ownFilters, setOwnFilters] = useState<ChecksFilters>(() => {
    // Nothing matches: failed checks of a subgraph that has none, as Figma draws for reviews.
    const quiet = subgraphs.find(name => !all.some(row => row.failed && row.subgraph === name));
    return state === 'filtered'
      ? { ...noFilters, subgraph: all[0]?.subgraph ?? 'all' }
      : state === 'nothing matches'
        ? { ...noFilters, result: 'failed', subgraph: quiet ?? 'all', onlyChanges: !quiet }
        : noFilters;
  });
  const filters = onFiltersChange ? (givenFilters ?? noFilters) : ownFilters;
  const setFilters = (next: Partial<ChecksFilters>) =>
    (onFiltersChange ?? setOwnFilters)({ ...filters, ...next });
  const [menuOpen, setMenuOpen] = useState(false);
  const [chipOpen, setChipOpen] = useState(false);
  const [retried, setRetried] = useState(false);
  const [copied, markCopied] = useCopied(1500);

  const loading = state === 'loading';
  const missing = target === null;
  const failed = (state === 'couldn’t load' && !retried) || missing;
  const kind = monolith ? 'monolith' : 'federation';
  const more = target?.schemaChecks.pageInfo.hasNextPage === true;

  const { result, subgraph, onlyChanges } = filters;
  const filtered = result !== 'all' || subgraph !== 'all' || onlyChanges;
  const shown = all.filter(
    row =>
      (result === 'all' || row.failed) &&
      (subgraph === 'all' || row.subgraph === subgraph) &&
      (!onlyChanges || row.changed),
  );
  const head = loading
    ? text.heads.loading
    : failed
      ? text.heads.couldntLoad
      : filtered && shown.length === 0
        ? {
            title: text.heads.nothing(
              result === 'failed',
              subgraph === 'all' || onlyChanges ? undefined : subgraph,
            ),
            lede: text.heads.list.lede,
          }
        : { title: checksHead(all), lede: text.heads.list.lede };

  const rules = (
    <Block
      variant="tray"
      label={text.rules.title}
      link={{ children: text.rules.link, href: '#', ...rulesLink }}
      loading={loading}
      skeleton="stat"
    >
      <StatGroup items={toCheckRuleStats(target)} />
    </Block>
  );

  const subgraphPanel = (
    <FilterPanel
      kind="single"
      label={text.filters.subgraph}
      options={[
        { value: 'all', label: 'All subgraphs' },
        ...subgraphs.map(name => ({ value: name, label: name })),
      ]}
      search={{
        label: text.filters.search,
        placeholder: text.filters.search,
        clearLabel,
      }}
      empty={text.filters.empty}
      value={subgraph}
      onValueChange={value => {
        setFilters({ subgraph: value });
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
            onRemove: () => setFilters({ subgraph: 'all' }),
            panel: { open: chipOpen, onOpenChange: setChipOpen, content: subgraphPanel },
          },
        ];

  const command = text.empty.commandFor(
    kind,
    `${place.organization}/${place.project}/${place.target}`,
  );

  return (
    <FixtureShell scope="target" {...place.shell} startOn={{ section: 'Checks', page: 'Checks' }}>
      {({ toolbar }) =>
        state === 'no checks yet' || (target != null && all.length === 0) ? (
          <PageWide toolbar={toolbar}>
            <EmptyState
              size="page"
              title={text.empty.title}
              docsLink={{ label: String(text.docs.children), href: text.docs.href }}
              setUpWidth="wide"
              setUp={
                <>
                  {rules}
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
                </>
              }
            >
              {text.empty.text}
            </EmptyState>
          </PageWide>
        ) : (
          <PageWide
            toolbar={toolbar}
            head={
              <PageHead
                titleKind={failed ? 'name' : 'statement'}
                title={head.title}
                lede={head.lede}
                docsLink={failed ? undefined : docsLink}
              />
            }
          >
            {failed ? null : rules}
            <ChecksBlock
              state={loading ? 'loading' : failed ? 'error' : 'list'}
              checks={shown.map(row => ({ ...row, href: '#', ...checkLink?.(row.id) }))}
              filter={{
                labels: filterRowLabels,
                menu: {
                  kind: 'menu',
                  open: menuOpen,
                  onOpenChange: setMenuOpen,
                  content: (
                    <FilterMenu
                      label={filterRowLabels.row}
                      items={[
                        ...(monolith
                          ? []
                          : [
                              {
                                id: 'subgraph',
                                label: text.filters.subgraph,
                                panel: subgraphPanel,
                              },
                              { type: 'divider' as const },
                            ]),
                        {
                          type: 'toggle',
                          id: 'changes',
                          label: text.filters.onlyChanges,
                          checked: onlyChanges,
                          onCheckedChange: checked => setFilters({ onlyChanges: checked }),
                        },
                      ]}
                    />
                  ),
                },
                filters: chips,
              }}
              quickFilter={{
                label: text.filters.result,
                value: result,
                onValueChange: value => setFilters({ result: value as ChecksFilters['result'] }),
                options: text.filters.results,
              }}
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
                action: {
                  label: text.nothingMatches.action,
                  onClick: () => (onFiltersChange ?? setOwnFilters)(noFilters),
                },
              }}
              onRetry={() => setRetried(true)}
              labels={checksBlockLabels(monolith)}
            />
          </PageWide>
        )
      }
    </FixtureShell>
  );
}

/**
 * Figma's Screen / Checks, on Page / Wide, with nectar's checks of the target the shell is in: the
 * rules every check is judged by in a tray, then the latest checks. The Subgraph filter, Only
 * with changes and All or Failed narrow the list, Load more asks for older checks, and a Monolith
 * target has no Subgraph filter or column.
 */
export const ChecksScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: projects, default: 'federation' },
    ...sessionControls,
  }),
  render: ({ state, project, ...session }) => (
    <Session {...session}>
      <Checks key={`${state}-${project}`} state={state} project={project} />
    </Session>
  ),
});
