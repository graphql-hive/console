import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import {
  Popover,
  SegmentedControl,
  Text,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { ActionList } from '../../../components/blocks/action-list/action-list';
import { ActivityList } from '../../../components/blocks/activity-list/activity-list';
import { Block, type BlockProps } from '../../../components/blocks/block/block';
import { ChecksList } from '../../../components/blocks/checks-list/checks-list';
import { CountSummary } from '../../../components/blocks/count-summary/count-summary';
import {
  Dashboard,
  type DashboardSize,
} from '../../../components/blocks/editing/dashboard/dashboard';
import { LinkList } from '../../../components/blocks/link-list/link-list';
import { Members } from '../../../components/blocks/members/members';
import { MetricAlert } from '../../../components/blocks/metric-alert/metric-alert';
import { MetricChart } from '../../../components/blocks/metric-chart/metric-chart';
import { PlanUsage } from '../../../components/blocks/plan-usage/plan-usage';
import { ProjectList } from '../../../components/blocks/project-list/project-list';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { TargetList } from '../../../components/blocks/target-list/target-list';
import { VersionList } from '../../../components/blocks/version-list/version-list';
import { Bars } from '../../../components/data/bars/bars';
import { Table } from '../../../components/data/table/table';
import { TimeSeries } from '../../../components/data/time-series/time-series';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { exportRows, settingRows } from '../../../fixtures/actions';
import { activityEvents } from '../../../fixtures/activity-list';
import { catalogBlock, type CatalogBlock } from '../../../fixtures/block-picker';
import {
  dashboardBlockMenu,
  everyBlockDashboard,
  rowOf,
  useDashboardLayout as useHeldLayout,
  type DashboardPlacement,
} from '../../../fixtures/dashboard';
import { FixtureBlockEditor, FixtureBlockPicker } from '../../../fixtures/dashboard-panels';
import { insightsOperations } from '../../../fixtures/insights';
import { savedFilterChart } from '../../../fixtures/insights-charts';
import {
  blockEditorText,
  blockLabels,
  blockPickerText,
  cardStyleOptions,
  dashboardLabels,
  dashboardText,
  orgDashboardText as text,
} from '../../../fixtures/labels';
import { alertStates } from '../../../fixtures/metric-alerts';
import { nectar, useAnswer } from '../../../fixtures/nectar';
import { projectRows } from '../../../fixtures/projects';
import { ShellActivityDocument, toAttentionRows } from '../../../fixtures/queries/activity';
import { SchemaChecksDocument, toCheckEntries } from '../../../fixtures/queries/checks';
import {
  DashboardClientsDocument,
  dashboardLede,
  DashboardPreviousWeekDocument,
  OrganizationDashboardDocument,
  periodLabel,
  toClientShares,
  toMembers,
  toWeekStats,
  useDashboardLayout,
} from '../../../fixtures/queries/dashboard';
import { lastWeek, weekBefore } from '../../../fixtures/queries/format';
import { fieldSummaries } from '../../../fixtures/schema-fields';
import { operationColumns, operationKey } from '../../../fixtures/tables';
import { targetRows } from '../../../fixtures/targets';
import { expiringTokens, openTickets } from '../../../fixtures/tokens';
import { usageChart, usageHeadline, usageRanges } from '../../../fixtures/usage';
import { versionRows } from '../../../fixtures/versions';
import { FixtureShell, useScreenOrganization } from '../../fixture-shell';
import { orgDashboardStyles as styles } from './dashboard.css';

const noop = () => undefined;

function RequestsControl(): ReactElement {
  const [view, setView] = useState('requests');
  return (
    <SegmentedControl
      aria-label="Show"
      size="sm"
      value={view}
      onValueChange={setView}
      options={[
        { value: 'requests', label: 'Requests' },
        { value: 'per-minute', label: 'Per minute' },
      ]}
    />
  );
}

function SavedChart({
  state,
  height,
}: {
  state: 'populated' | 'by-project';
  /** The plot's height as the dashboard's blocks draw it in Figma. */
  height: number;
}): ReactElement {
  const { chart, ...head } = savedFilterChart(state);
  return (
    <MetricChart {...head}>
      <TimeSeries {...chart} height={height} />
    </MetricChart>
  );
}

const usageRange = {
  name: 'Range',
  value: 'This month',
  panel: { kind: 'menu', content: <FilterMenu label="Range" items={usageRanges} /> },
} as const;

type Drawn = Pick<BlockProps, 'count' | 'meta' | 'footer' | 'control'> & { content: ReactNode };

type Placed = DashboardPlacement & {
  project?: { slug: string } | null;
  target?: { id: string; slug: string } | null;
};

// The Insights page of the block's target. Without a target there is nowhere to go.
const insightsOf = (target: string | undefined, children: string) =>
  target ? { href: '#', children } : undefined;

/** What Unused fields and Deprecated fields say of the target's schema. */
function FieldSummary({
  kind,
  narrow,
}: {
  kind: keyof typeof fieldSummaries;
  narrow: boolean;
}): ReactElement {
  const { sentence, ...summary } = fieldSummaries[kind];
  return (
    <CountSummary layout={narrow ? 'stacked' : 'inline'} {...summary}>
      {sentence}
    </CountSummary>
  );
}

/** Who sent the requests of the block's target this week. Each client links to its Insights. */
function ClientBars({ target }: { target: string }): ReactElement {
  const { items } = toClientShares(
    useAnswer(DashboardClientsDocument, {
      target: { byId: target },
      period: lastWeek(nectar.now),
    }),
  );
  return <Bars items={items.map(entry => (entry.muted ? entry : { ...entry, href: '#' }))} />;
}

/** The latest schema checks of the block's target. */
function LatestChecks({ target }: { target: string }): ReactElement {
  const asked = useAnswer(SchemaChecksDocument, { target: { byId: target }, first: 3 });
  return <ChecksList items={toCheckEntries(asked?.target, nectar.now)} />;
}

/** What the organization-wide blocks show, from nectar. */
type Shown = {
  attention: ReturnType<typeof toAttentionRows>;
  week: ReturnType<typeof toWeekStats>;
  weekLabel: string;
  members: ReturnType<typeof toMembers>;
  firstTarget?: string;
};

/**
 * What each block of the dashboard shows. Needs attention, the stats, Clients, Members and Schema
 * checks are nectar's; the rest is still fixture data. A block without a drawing says its name.
 */
function draw(block: Placed, shown: Shown): Drawn {
  const narrow = block.size === 's';
  // A block that was not given a target shows the organization's first.
  const target = block.target?.id ?? shown.firstTarget;
  switch (block.kind ?? block.id) {
    case 'attention':
      return {
        count: shown.attention.length,
        meta: 'All targets · now',
        footer: {
          href: '#',
          children: 'Open all',
        },
        // As many as the block has room for; the count and Open all cover the rest.
        content: <ActionList items={shown.attention.slice(0, block.size === 'l' ? 5 : 3)} />,
      };
    case 'week':
    case 'stat-group':
      return {
        meta: shown.weekLabel,
        content: <StatGroup layout={narrow ? 'grid' : 'row'} items={shown.week} />,
      };
    case 'requests':
      return {
        meta: 'last 7 days',
        control: <RequestsControl />,
        content: <SavedChart state="by-project" height={272} />,
      };
    case 'latency':
    case 'chart':
      return {
        meta: 'last 7 days',
        footer: insightsOf(target, 'Open in Insights'),
        content: <SavedChart state="populated" height={194} />,
      };
    case 'clients':
      return {
        meta: 'last 7 days',
        footer: insightsOf(target, 'All clients'),
        content: target ? <ClientBars target={target} /> : null,
      };
    case 'activity':
      return {
        footer: { href: '#', children: 'All activity' },
        content: <ActivityList items={narrow ? activityEvents.slice(0, 4) : activityEvents} />,
      };
    case 'projects':
      return {
        count: 12,
        footer: { href: '#', children: 'All projects' },
        content: <ProjectList size={block.size === 'l' ? 'm' : block.size} items={projectRows} />,
      };
    case 'tokens':
      return {
        footer: { href: '#', children: 'All access tokens' },
        content: <LinkList font="codeSmall" endTone="warning" items={expiringTokens} />,
      };
    case 'tickets':
      return {
        footer: { href: '#', children: 'All tickets' },
        content: <LinkList items={openTickets} />,
      };
    case 'targets':
      return { content: <TargetList size={narrow ? 's' : 'm'} items={targetRows} /> };
    case 'operations':
      return {
        meta: 'last 7 days',
        footer: insightsOf(target, 'All operations'),
        content: (
          <Table
            label={block.name}
            density="comfortable"
            columns={operationColumns(block.size === 's' ? 'm' : block.size)}
            rows={insightsOperations.slice(0, 8)}
            rowKey={operationKey}
            rowHref={() => '#'}
            sort={{ key: 'requests', direction: 'desc' }}
            onSortChange={noop}
          />
        ),
      };
    case 'history':
      return {
        footer: { href: '#', children: 'All versions' },
        content: <VersionList size={narrow ? 's' : 'm'} items={versionRows} />,
      };
    case 'unused':
    case 'deprecated':
      return {
        content: <FieldSummary kind={block.kind as 'unused' | 'deprecated'} narrow={narrow} />,
      };
    case 'alert':
      return { content: <MetricAlert {...alertStates.firing!} /> };
    case 'members':
      return {
        meta: shown.members.waiting > 0 ? `${shown.members.waiting} waiting` : undefined,
        footer: {
          href: '#',
          children: 'Invite member',
        },
        content: (
          <Members
            count={shown.members.count}
            roles={shown.members.roles}
            invitationsLabel="Pending invitations"
            invitations={shown.members.invitations}
            empty="No invitations waiting."
            more={shown.members.more}
          />
        ),
      };
    case 'usage':
      return {
        meta: 'Pro plan',
        footer: {
          href: '#',
          children: 'Billing & plan',
        },
        content: (
          <PlanUsage {...usageHeadline('populated')} size={narrow ? 's' : 'm'} range={usageRange}>
            <TimeSeries {...usageChart('populated')} />
          </PlanUsage>
        ),
      };
    case 'exports':
      return { content: <ActionList items={exportRows.populated!} /> };
    case 'settings':
      return {
        footer: {
          href: '#',
          children: 'All settings',
        },
        content: <ActionList items={settingRows.populated!} />,
      };
    case 'checks':
      return {
        content: target ? <LatestChecks target={target} /> : <ChecksList items={[]} />,
      };
    default:
      return {
        content: (
          <Text variant="body-dense" tone="secondary">
            {text.goesHere(block.name)}
          </Text>
        ),
      };
  }
}

type Panel = { kind: 'add' } | { kind: 'swap'; id: string } | { kind: 'edit'; id: string };

type OrgDashboardProps = {
  /** Opens in Edit layout, for the rearranging flow. */
  startEditing?: boolean;
  /**
   * Shows one of every block of the catalog in place of the viewer's layout. Changes to it are
   * held on the page and nothing is sent to nectar.
   */
  everyBlock?: boolean;
};

/**
 * The organization's dashboard on the working shell, with Edit layout: move, resize, swap, edit,
 * add and remove blocks, and undo. The layout is the viewer's in nectar, so it is kept, and every
 * change to it is a mutation. Not a component to ship.
 */
export function OrgDashboard({
  startEditing = false,
  everyBlock = false,
}: OrgDashboardProps): ReactElement {
  const { organization, shell } = useScreenOrganization();
  const week = lastWeek(nectar.now);
  const data = useAnswer(OrganizationDashboardDocument, {
    organizationSlug: organization,
    week,
  })?.organizationBySlug;
  const before = useAnswer(DashboardPreviousWeekDocument, {
    organizationSlug: organization,
    before: weekBefore(nectar.now),
  });
  const happening = useAnswer(ShellActivityDocument, { organizationSlug: organization });
  const needing = new Set(
    (happening?.organizationBySlug?.attention ?? []).flatMap(item => item.project?.id ?? []),
  ).size;
  const shown: Shown = {
    attention: toAttentionRows(happening, nectar.now),
    week: toWeekStats(data ?? undefined, before),
    weekLabel: periodLabel(week),
    members: toMembers(data ?? undefined, nectar.now),
    firstTarget: data?.projects.edges.flatMap(edge => edge.node.targets.edges)[0]?.node.id,
  };
  const saved = useDashboardLayout(organization, data ?? undefined);
  const held = useHeldLayout(everyBlockDashboard);
  const { layout, setLayout, replace, reset, canUndo, undo, forget } = everyBlock
    ? { ...held, reset: () => held.setLayout(everyBlockDashboard) }
    : saved;
  const [editing, setEditing] = useState(startEditing);
  const [panel, setPanel] = useState<Panel>();
  const [side, setSide] = useState<'top' | 'bottom'>('bottom');
  const [added, setAdded] = useState(0);
  /** What the open panel sits beside: an Add block button, or a block's pencil. */
  const anchor = useRef<Element | null>(null);
  const toolbarAdd = useRef<HTMLElement>(null);
  const tile = useRef<HTMLButtonElement>(null);
  const cells = useRef(new Map<string, HTMLDivElement>());
  /** The block that was just added or swapped in. It comes into view and its handle takes the focus. */
  const arrived = useRef<string | undefined>(undefined);

  useEffect(() => {
    const cell = arrived.current && cells.current.get(arrived.current)?.closest('[data-block]');
    if (cell) {
      arrived.current = undefined;
      cell.scrollIntoView({ block: 'nearest' });
      cell.querySelector('button')?.focus({ preventScroll: true });
    }
  });

  const change = (id: string, next: Partial<DashboardPlacement>) =>
    setLayout(layout.map(block => (block.id === id ? { ...block, ...next } : block)));
  const move = (id: string, index: number) => {
    const moved = layout.find(block => block.id === id);
    if (moved) {
      const rest = layout.filter(block => block.id !== id);
      setLayout([...rest.slice(0, index), moved, ...rest.slice(index)]);
    }
  };

  const open = (next: Panel, beside: Element | null | undefined, where: 'top' | 'bottom') => {
    anchor.current = beside ?? null;
    setSide(where);
    setPanel(next);
  };
  // After the menu has closed and given its button the focus back, so the panel keeps the focus.
  const openFromMenu = (next: Panel & { id: string }) =>
    setTimeout(() => {
      const button = cells.current.get(next.id)?.querySelector('button[aria-haspopup="menu"]');
      open(next, button, 'bottom');
    }, 0);

  const placed = (block: CatalogBlock, size: DashboardSize): DashboardPlacement => {
    const scoped = catalogBlock(block.id)?.group.scoped ?? false;
    return {
      id: `${block.id}-${added}`,
      kind: block.id,
      name: block.title,
      size,
      variant: 'open',
      sizes: block.sizes,
      filter: scoped,
      insights: scoped,
    };
  };

  const current =
    panel && panel.kind !== 'add' ? layout.find(block => block.id === panel.id) : undefined;

  const head = (
    <PageHead
      titleKind="name"
      overline={text.overline}
      title={text.title}
      lede={dashboardLede(data ?? undefined, needing) ?? text.lede}
    />
  );

  const cardStyle = (block: DashboardPlacement): MenuItems => [
    {
      type: 'radio',
      label: blockLabels.cardStyle,
      value: block.variant,
      onValueChange: (variant: string) =>
        replace(
          layout.map(other =>
            other.id === block.id ? { ...other, variant: variant as typeof other.variant } : other,
          ),
        ),
      options: cardStyleOptions,
    },
  ];

  return (
    <FixtureShell
      scope="organization"
      {...shell}
      action={{ label: text.newProject, icon: 'plus', onClick: noop }}
      secondaryAction={{ label: dashboardText.edit, onClick: () => setEditing(true) }}
      modeActions={
        editing
          ? [
              { label: dashboardText.undo, disabled: !canUndo, onClick: undo },
              { label: dashboardText.reset, onClick: reset },
              {
                label: dashboardText.add,
                variant: 'secondary',
                ref: toolbarAdd,
                onClick: () => open({ kind: 'add' }, toolbarAdd.current, 'bottom'),
              },
              {
                label: dashboardText.done,
                variant: 'soft',
                onClick: () => {
                  setEditing(false);
                  setPanel(undefined);
                  forget();
                },
              },
            ]
          : undefined
      }
    >
      {({ toolbar }) => (
        <PageWide toolbar={toolbar} head={head}>
          <Dashboard
            labels={dashboardLabels}
            editing={editing}
            onMove={move}
            add={{
              label: dashboardText.add,
              ref: tile,
              onClick: () => open({ kind: 'add' }, tile.current, 'top'),
            }}
            blocks={layout.map(block => {
              const { content, ...drawn } = draw(block, shown);
              return {
                id: block.id,
                name: block.name,
                size: block.size,
                variant: block.variant,
                content: (
                  <div
                    className={styles.block}
                    ref={element => {
                      if (element) {
                        cells.current.set(block.id, element);
                      } else {
                        cells.current.delete(block.id);
                      }
                    }}
                  >
                    <Block
                      label={block.name}
                      variant={block.variant}
                      {...drawn}
                      menu={{
                        quiet: !editing,
                        label: blockLabels.edit(block.name),
                        items: !editing
                          ? cardStyle(block)
                          : dashboardBlockMenu(block, {
                              onSwap: () => openFromMenu({ kind: 'swap', id: block.id }),
                              onEditFilter: () => openFromMenu({ kind: 'edit', id: block.id }),
                              insightsHref: '#',
                              onSizeChange: size => change(block.id, { size }),
                              onVariantChange: variant => change(block.id, { variant }),
                              onRemove: () =>
                                setLayout(layout.filter(other => other.id !== block.id)),
                              canUndo,
                              onUndo: undo,
                            }),
                      }}
                    >
                      {content}
                    </Block>
                  </div>
                ),
              };
            })}
          />
          <Popover
            kind="panel"
            label={
              panel?.kind === 'edit'
                ? blockEditorText.title
                : current
                  ? blockPickerText.swapFor(current.name)
                  : blockPickerText.add
            }
            open={panel !== undefined}
            onOpenChange={next => (next ? undefined : setPanel(undefined))}
            anchor={anchor}
            side={side}
            align={panel?.kind === 'add' && side === 'bottom' ? 'end' : 'start'}
          >
            {panel?.kind === 'edit' && current ? (
              <FixtureBlockEditor
                name={current.name}
                onCancel={() => setPanel(undefined)}
                onSaved={name => {
                  change(current.id, { name });
                  setPanel(undefined);
                }}
              />
            ) : panel ? (
              <FixtureBlockPicker
                swap={
                  current
                    ? {
                        id: current.kind ?? current.id,
                        name: current.name,
                        size: current.size,
                        row: rowOf(layout, current.id),
                      }
                    : undefined
                }
                onCancel={() => setPanel(undefined)}
                onDone={(block, size) => {
                  const next = placed(block, size);
                  arrived.current = next.id;
                  setAdded(added + 1);
                  setLayout(
                    current
                      ? layout.map(other =>
                          other.id === current.id
                            ? { ...next, size: current.size, variant: current.variant }
                            : other,
                        )
                      : [...layout, next],
                  );
                  setPanel(undefined);
                }}
              />
            ) : null}
          </Popover>
        </PageWide>
      )}
    </FixtureShell>
  );
}
