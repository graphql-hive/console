import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import {
  Popover,
  SegmentedControl,
  Text,
  type MenuItems,
} from '@graphql-hive/honeycomb-primitives';
import { ActionList } from '../../../components/blocks/action-list/action-list';
import { Block, type BlockProps } from '../../../components/blocks/block/block';
import { ChecksList } from '../../../components/blocks/checks-list/checks-list';
import {
  Dashboard,
  type DashboardSize,
} from '../../../components/blocks/editing/dashboard/dashboard';
import { Members } from '../../../components/blocks/members/members';
import { MetricChart } from '../../../components/blocks/metric-chart/metric-chart';
import { PlanUsage } from '../../../components/blocks/plan-usage/plan-usage';
import { StatGroup } from '../../../components/blocks/stat-group/stat-group';
import { Bars } from '../../../components/data/bars/bars';
import { TimeSeries } from '../../../components/data/time-series/time-series';
import { FilterMenu } from '../../../components/filters/filter-menu/filter-menu';
import { PageHead } from '../../../components/layouts/page-head/page-head';
import { PageWide } from '../../../components/layouts/page/page';
import { exportRows, settingRows } from '../../../fixtures/actions';
import { addressOf } from '../../../fixtures/address';
import { catalogueBlock, type CatalogueBlock } from '../../../fixtures/block-picker';
import { checkRows } from '../../../fixtures/checks';
import { dashboardBlockMenu, rowOf, type DashboardPlacement } from '../../../fixtures/dashboard';
import { FixtureBlockEditor, FixtureBlockPicker } from '../../../fixtures/dashboard-panels';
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
import { nectar, useAnswer } from '../../../fixtures/nectar';
import { ShellActivityDocument, toAttentionRows } from '../../../fixtures/queries/activity';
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
import { usageChart, usageHeadline, usageRanges } from '../../../fixtures/usage';
import { FixtureShell, useShellOrganization } from '../../fixture-shell';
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

// The Insights page of the block's target. A block with no target has nowhere to go.
const insightsOf = (block: Placed, organization: string, page: string, children: string) =>
  block.project && block.target
    ? {
        href: addressOf({
          organization,
          project: block.project.slug,
          target: block.target.slug,
          location: { section: 'Insights', page },
        }),
        children,
      }
    : undefined;

/** Who sent the requests of the block's target this week. */
function ClientBars({ target }: { target: string }): ReactElement {
  const { items } = toClientShares(
    useAnswer(DashboardClientsDocument, {
      target: { byId: target },
      period: lastWeek(nectar.now),
    }),
  );
  return <Bars items={items} />;
}

/** What the organization-wide blocks show, from nectar. */
type Shown = {
  organization: string;
  attention: ReturnType<typeof toAttentionRows>;
  week: ReturnType<typeof toWeekStats>;
  weekLabel: string;
  members: ReturnType<typeof toMembers>;
};

/**
 * What each block of the dashboard shows. The lists and numbers are nectar's; the charts, Usage,
 * Exports and Settings are still fixture data. A block without a drawing says its name.
 */
function draw(block: Placed, shown: Shown): Drawn {
  const narrow = block.size === 's';
  const { organization } = shown;
  switch (block.kind ?? block.id) {
    case 'attention':
      return {
        count: shown.attention.length,
        meta: 'All targets · now',
        footer: {
          href: addressOf({ organization, location: { section: 'Activity', page: 'Activity' } }),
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
        footer: insightsOf(block, organization, 'Overview', 'Open in Insights'),
        content: <SavedChart state="populated" height={194} />,
      };
    case 'clients':
      return {
        meta: 'last 7 days',
        footer: insightsOf(block, organization, 'Clients', 'All clients'),
        content: block.target ? <ClientBars target={block.target.id} /> : null,
      };
    case 'members':
      return {
        meta: shown.members.waiting > 0 ? `${shown.members.waiting} waiting` : undefined,
        footer: {
          href: addressOf({
            organization,
            location: { section: 'Membership', page: 'Invitations' },
          }),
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
          href: addressOf({ organization, location: { section: 'Subscription' } }),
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
          href: addressOf({ organization, location: { section: 'Settings', page: 'General' } }),
          children: 'All settings',
        },
        content: <ActionList items={settingRows.populated!} />,
      };
    case 'checks':
      return { meta: 'last 7 days', content: <ChecksList items={checkRows} /> };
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

export type OrgDashboardProps = {
  /** Opens in Edit layout, for the rearranging flow. */
  startEditing?: boolean;
};

/**
 * The organization's dashboard on the working shell, with Edit layout: move, resize, swap, edit,
 * add and remove blocks, and undo. The layout is the viewer's in nectar, so it is kept, and every
 * change to it is a mutation. Not a component to ship.
 */
export function OrgDashboard({ startEditing = false }: OrgDashboardProps): ReactElement {
  const [own, setOwn] = useState('acme');
  const organization = useShellOrganization() ?? own;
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
    organization,
    attention: toAttentionRows(happening, nectar.now),
    week: toWeekStats(data ?? undefined, before),
    weekLabel: periodLabel(week),
    members: toMembers(data ?? undefined, nectar.now),
  };
  const { layout, setLayout, replace, reset, canUndo, undo, forget } = useDashboardLayout(
    organization,
    data ?? undefined,
  );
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

  const placed = (block: CatalogueBlock, size: DashboardSize): DashboardPlacement => {
    const scoped = catalogueBlock(block.id)?.group.scoped ?? false;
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
      organization={organization}
      onOrganizationChange={setOwn}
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
                              insightsHref: '#/acme/storefront-api/production/insights',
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
