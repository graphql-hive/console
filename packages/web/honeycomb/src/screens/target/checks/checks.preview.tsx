import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { CodeBlock } from '@graphql-hive/honeycomb-primitives';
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
import {
  checkMonolithRows,
  checkOlderRows,
  checkRows,
  checks,
  checksBlockLabels,
  checkSubgraphOptions,
} from '../../../fixtures/schema-checks';
import { checkRules, checkRulesNoContracts } from '../../../fixtures/stats';
import { FixtureShell, type FixtureLink } from '../../fixture-shell';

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

export function Checks({
  state,
  project,
  filters: givenFilters,
  onFiltersChange,
  checkLink,
  rulesLink,
}: Props): ReactElement {
  const monolith = project === 'monolith';
  const [ownFilters, setOwnFilters] = useState<ChecksFilters>(
    state === 'filtered'
      ? { ...noFilters, subgraph: 'users' }
      : state === 'nothing matches'
        ? // Figma's nothing-matches frame: no check on reviews failed.
          { ...noFilters, result: 'failed', subgraph: 'reviews' }
        : noFilters,
  );
  const filters = onFiltersChange ? (givenFilters ?? noFilters) : ownFilters;
  const setFilters = (next: Partial<ChecksFilters>) =>
    (onFiltersChange ?? setOwnFilters)({ ...filters, ...next });
  const [menuOpen, setMenuOpen] = useState(false);
  const [chipOpen, setChipOpen] = useState(false);
  const [older, setOlder] = useState(false);
  const [retried, setRetried] = useState(false);
  const [copied, setCopied] = useState(false);

  const loading = state === 'loading';
  const failed = state === 'couldn’t load' && !retried;
  const kind = monolith ? 'monolith' : 'federation';

  const all = monolith ? checkMonolithRows : [...checkRows, ...(older ? checkOlderRows : [])];
  const { result, subgraph, onlyChanges } = filters;
  const filtered = result !== 'all' || subgraph !== 'all' || onlyChanges;
  const shown = all.filter(
    row =>
      (result === 'all' || row.result.label === 'Failed') &&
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
        : text.heads[monolith ? 'monolith' : 'list'];

  const rules = (
    <Block
      variant="tray"
      label={text.rules.title}
      link={{ children: text.rules.link, href: '#', ...rulesLink }}
      loading={loading}
      skeleton="stat"
    >
      <StatGroup items={monolith ? checkRulesNoContracts : checkRules.populated!} />
    </Block>
  );

  const subgraphPanel = (
    <FilterPanel
      kind="single"
      label={text.filters.subgraph}
      options={checkSubgraphOptions}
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

  const command = text.empty.command[kind];

  return (
    <FixtureShell scope="target" startOn={{ section: 'Checks', page: 'Checks' }}>
      {({ toolbar }) =>
        state === 'no checks yet' ? (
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
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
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
                  : monolith || older
                    ? text.showing.all(shown.length)
                    : text.showing.latest(shown.length)
              }
              onLoadMore={filtered || monolith || older ? undefined : () => setOlder(true)}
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
 * Figma's Screen / Checks, on Page / Wide: the rules every check is judged by in a tray, then the
 * latest checks. The Subgraph filter, Only with changes and All or Failed narrow the list, Load
 * more adds the older checks, and a Monolith target has no Subgraph filter or column.
 */
export const ChecksScreen = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    state: { type: 'select', options: states, default: 'default' },
    project: { type: 'radio', options: projects, default: 'federation' },
  }),
  render: values => <Checks key={`${values.state}-${values.project}`} {...values} />,
});
