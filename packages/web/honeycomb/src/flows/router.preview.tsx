import { useMemo, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button, ToastProvider } from '@graphql-hive/honeycomb-primitives';
// oxlint-disable-next-line no-restricted-imports -- the one preview that runs a router; components never import it
import {
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Link,
  notFound,
  Outlet,
  RouterProvider,
  useNavigate,
  useParams,
  useRouter,
  useRouterState,
} from '@tanstack/react-router';
import { NotHere } from '../components/layouts/not-here/not-here';
import { PageWide } from '../components/layouts/page/page';
import type { SidebarEntry } from '../components/navigation/sidebar/sidebar';
import type { AppsFilters } from '../fixtures/apps';
import { defaultGraph, type CdnGateway } from '../fixtures/cdn';
import { checkRulesPage } from '../fixtures/check-rules';
import { toDateText } from '../fixtures/dates';
import { versionSceneOf, type VersionTab } from '../fixtures/history';
import { notHereText, toastLabels } from '../fixtures/labels';
import { sidebars, withCurrent } from '../fixtures/navigation';
import { sessionControls, useSession, type SessionValues } from '../fixtures/nectar';
import { projectTargets } from '../fixtures/project-overview';
import { proposalSceneOf, proposalScenes, type ProposalTab } from '../fixtures/proposals';
import { checkSceneOf, type CheckTab } from '../fixtures/schema-checks';
import { targetOverview } from '../fixtures/target-overview';
import { noTracesFilters, type TracesFilters } from '../fixtures/traces';
import type { Location } from '../fixtures/use-place';
import { FixtureShell, type FixtureLink } from '../screens/fixture-shell';
import { AccessTokens } from '../screens/organization/access-tokens/access-tokens.preview';
import { Activity } from '../screens/organization/activity/activity.preview';
import { AuditLog } from '../screens/organization/activity/audit-log/audit-log.preview';
import { OrgDashboard } from '../screens/organization/dashboard/dashboard';
import { Groups } from '../screens/organization/membership/groups.preview';
import { Invitations } from '../screens/organization/membership/invitations.preview';
import { Members } from '../screens/organization/membership/members.preview';
import { Roles } from '../screens/organization/membership/roles.preview';
import { Channel } from '../screens/organization/notifications/channel.preview';
import { Channels } from '../screens/organization/notifications/channels.preview';
import { EmailDeliveries } from '../screens/organization/notifications/email-deliveries.preview';
import { Policy } from '../screens/organization/policy/policy.preview';
import { Projects } from '../screens/organization/projects/projects.preview';
import { General } from '../screens/organization/settings/general.preview';
import { Integrations } from '../screens/organization/settings/integrations.preview';
import { SingleSignOn } from '../screens/organization/settings/single-sign-on.preview';
import { ManageSubscription } from '../screens/organization/subscription/manage.preview';
import { Subscription } from '../screens/organization/subscription/subscription.preview';
import { Support } from '../screens/organization/support/support.preview';
import { Ticket } from '../screens/organization/support/ticket.preview';
import { Tokens as ProjectTokens } from '../screens/project/access-tokens/access-tokens.preview';
import { Composition } from '../screens/project/composition/composition.preview';
import { Overview as ProjectOverview } from '../screens/project/overview/overview.preview';
import { Policy as ProjectPolicy } from '../screens/project/policy/policy.preview';
import { Settings as ProjectSettings } from '../screens/project/settings/settings.preview';
import { Report } from '../screens/project/upgrade-report/upgrade-report.preview';
import { Apps } from '../screens/target/apps/apps.preview';
import { AppDeployment } from '../screens/target/apps/deployment.preview';
import { AppRules } from '../screens/target/apps/rules.preview';
import { Check } from '../screens/target/checks/check.preview';
import { Checks } from '../screens/target/checks/checks.preview';
import { CheckRules } from '../screens/target/checks/rules.preview';
import { InsightsClient } from '../screens/target/insights/client.preview';
import { InsightsClients } from '../screens/target/insights/clients.preview';
import type { InsightsHostProps } from '../screens/target/insights/insights';
import { savedFilterFilters, type InsightsFilters } from '../screens/target/insights/insights-bar';
import { InsightsOperation } from '../screens/target/insights/operation.preview';
import { InsightsOperations } from '../screens/target/insights/operations.preview';
import { InsightsOverview } from '../screens/target/insights/overview.preview';
import { SavedFilters } from '../screens/target/insights/saved-filters.preview';
import { Lab } from '../screens/target/lab/lab.preview';
import { Alert } from '../screens/target/metric-alerts/alert.preview';
import { AlertHistory } from '../screens/target/metric-alerts/history.preview';
import { AlertRules } from '../screens/target/metric-alerts/rules.preview';
import { Overview as TargetOverview } from '../screens/target/overview/overview.preview';
import { Cdn } from '../screens/target/schema/cdn/cdn.preview';
import { Contracts } from '../screens/target/schema/contracts/contracts.preview';
import { Version as HistoryVersion } from '../screens/target/schema/history/version.preview';
import { Versions as HistoryVersions } from '../screens/target/schema/history/versions.preview';
import { SchemaNotificationsPage } from '../screens/target/schema/notifications/notifications.preview';
import { Overview as SchemaOverview } from '../screens/target/schema/overview.preview';
import { EditProposal } from '../screens/target/schema/proposals/edit.preview';
import { Proposal } from '../screens/target/schema/proposals/proposal.preview';
import { Proposals } from '../screens/target/schema/proposals/proposals.preview';
import { Sdl as SchemaSdl } from '../screens/target/schema/sdl.preview';
import { Type as SchemaType } from '../screens/target/schema/type.preview';
import { Settings as TargetSettings } from '../screens/target/settings/settings.preview';
import { Trace } from '../screens/target/traces/trace.preview';
import { Traces } from '../screens/target/traces/traces.preview';
import { ManageInstance } from '../screens/user/manage-instance/manage-instance.preview';
import { ProfileSettings } from '../screens/user/profile-settings/profile-settings.preview';
import { routerPreviewStyles as styles } from './router.preview.css';

export const nav: NavPath = 'Flows/Router';

const loads = ['instant', 'slow', 'fails'] as const;

type Load = (typeof loads)[number];

const slug = (label: string) => label.toLowerCase().replaceAll(' ', '-');

const pathTo = ({ section, page }: Location) =>
  `/${[section, ...(page ? [page] : [])].map(slug).join('/')}`;

const link = (path: string): FixtureLink => ({ href: path, render: <Link to={path} /> });

// A section with pages opens on its first page.
const wire = (entry: SidebarEntry): SidebarEntry => ({
  ...entry,
  ...link(pathTo({ section: entry.label, page: entry.pages?.[0]?.label })),
  pages: entry.pages?.map(page => ({
    ...page,
    ...link(pathTo({ section: entry.label, page: page.label })),
  })),
});

const placesOf = (scope: 'organization' | 'project'): Location[] =>
  [...sidebars[scope].items, ...sidebars[scope].footerItems].flatMap(entry =>
    entry.pages
      ? entry.pages.map(page => ({ section: entry.label, page: page.label }))
      : [{ section: entry.label }],
  );

// A page under a Sidebar page, such as one channel, is at that page.
const placeAt = (pathname: string, places: Location[]): Location =>
  places
    .filter(place => pathname === pathTo(place) || pathname.startsWith(`${pathTo(place)}/`))
    .sort((a, b) => pathTo(b).length - pathTo(a).length)[0] ?? { section: '' };

const organizationPlaces = placesOf('organization');
const projectPlaces = placesOf('project');

// The fixtures hold one project, so every project row opens it.
const projectPath = '/projects/graphql-hive';
const inProject = (place: Location) => `${projectPath}${pathTo(place)}`;
const compositionPath = inProject({ section: 'Composition' });
const reportPath = `${compositionPath}/upgrade-report`;
const targetPath = (target: string) => `${projectPath}/targets/${target}/overview`;
const schemaPath = (target: string) => `${projectPath}/targets/${target}/schema`;
const typePath = (target: string, type: string) => `${schemaPath(target)}/${type}`;
const sdlPath = (target: string) => `${schemaPath(target)}/sdl`;
const historyPath = (target: string) => `${projectPath}/targets/${target}/history`;
const versionPath = (target: string, version: string) => `${historyPath(target)}/${version}`;
const proposalsPath = (target: string) => `${projectPath}/targets/${target}/proposals`;
const proposalPath = (target: string, id: string) => `${proposalsPath(target)}/${id}`;
const contractsPath = (target: string) => `${projectPath}/targets/${target}/contracts`;
const schemaNotificationsPath = (target: string) =>
  `${projectPath}/targets/${target}/notifications`;
const cdnPath = (target: string) => `${projectPath}/targets/${target}/cdn`;
const checksPath = (target: string) => `${projectPath}/targets/${target}/checks`;
const checkPath = (target: string, id: string) => `${checksPath(target)}/${id}`;
const checkRulesPath = (target: string) => `${checksPath(target)}/rules`;

// The pages under the target Sidebar's Schema item that have a screen so far.
const schemaPages: Record<string, (target: string) => string> = {
  Schema: schemaPath,
  Proposals: proposalsPath,
  History: historyPath,
  Contracts: contractsPath,
  Notifications: schemaNotificationsPath,
  CDN: cdnPath,
};

// The same for the Checks item.
const checksPages: Record<string, (target: string) => string> = {
  Checks: checksPath,
  Rules: checkRulesPath,
};

const insightsPath = (target: string) => `${projectPath}/targets/${target}/insights`;

// The same for the Insights item.
const insightsPages: Record<string, (target: string) => string> = {
  Overview: insightsPath,
  Operations: target => `${insightsPath(target)}/operations`,
  Clients: target => `${insightsPath(target)}/clients`,
  'Saved filters': target => `${insightsPath(target)}/saved-filters`,
};

const alertsPath = (target: string) => `${projectPath}/targets/${target}/alerts`;

// The same for the Metric Alerts item.
const alertPath = (target: string, id: string) => `${alertsPath(target)}/${id}`;
const alertsPages: Record<string, (target: string) => string> = {
  History: alertsPath,
  Rules: target => `${alertsPath(target)}/rules`,
};

const tracesPath = (target: string) => `${projectPath}/targets/${target}/traces`;

const labPath = (target: string) => `${projectPath}/targets/${target}/lab`;

const appsPath = (target: string) => `${projectPath}/targets/${target}/apps`;

// The same for the Apps item.
const appsPages: Record<string, (target: string) => string> = {
  Apps: appsPath,
  Rules: target => `${appsPath(target)}/rules`,
};

const targetSettingsPath = (target: string) => `${projectPath}/targets/${target}/settings`;

const targetPages: Record<string, Record<string, (target: string) => string>> = {
  Apps: appsPages,
  Schema: schemaPages,
  Checks: checksPages,
  Insights: insightsPages,
  'Metric Alerts': alertsPages,
};

// A page under a Sidebar page, such as one check, is at that page: the longest path that fits.
const targetLocation = (pathname: string, target: string): Location =>
  Object.entries(targetPages)
    .flatMap(([section, pages]) =>
      Object.entries(pages).map(([page, path]) => ({ section, page, path: path(target) })),
    )
    .filter(at => pathname === at.path || pathname.startsWith(`${at.path}/`))
    .sort((a, b) => b.path.length - a.path.length)
    // An alert and its form are under Rules, though their addresses sit beside it.
    .map(({ section, page, path }) =>
      section === 'Metric Alerts' && pathname !== path
        ? { section, page: 'Rules' }
        : { section, page },
    )[0] ??
  (pathname.startsWith(tracesPath(target))
    ? { section: 'Traces' }
    : pathname.startsWith(labPath(target))
      ? { section: 'Lab' }
      : pathname.startsWith(targetSettingsPath(target))
        ? { section: 'Settings' }
        : { section: 'Overview' });

// The Insights range and filters are part of the address:
// `?from=now-7d&to=now&client=hive-app&operation=AddToCart,CartSummary&field=User.fullName`.
type Search = Record<string, unknown>;

const listOf = (value: unknown): string[] =>
  value === undefined || value === '' ? [] : String(value).split(',');

const insightsFiltersOf = (search: Search): InsightsFilters => ({
  operations: listOf(search.operation),
  clients: listOf(search.client),
  field: String(search.field ?? ''),
  range: { from: String(search.from ?? 'now-7d'), to: String(search.to ?? 'now') },
});

const insightsSearchOf = ({ range, clients, operations, field }: InsightsFilters) => ({
  from: range.from,
  to: range.to,
  ...(clients.length > 0 ? { client: clients.join(',') } : {}),
  ...(operations.length > 0 ? { operation: operations.join(',') } : {}),
  ...(field ? { field } : {}),
});

// What a link from one Insights page to another keeps: the range and the client filter.
const insightsCarried = (search: Search) =>
  insightsSearchOf({ ...insightsFiltersOf(search), operations: [], field: '' });

// The Traces filters are part of the address too: `?status=error&min=500&id=3f9c2a71`.
const tracesFiltersOf = (search: Search): TracesFilters => ({
  range: { from: String(search.from ?? 'now-7d'), to: String(search.to ?? 'now') },
  operation: listOf(search.operation),
  client: listOf(search.client),
  subgraph: listOf(search.subgraph),
  status: listOf(search.status),
  type: listOf(search.type),
  errorCode: listOf(search.code),
  httpStatus: listOf(search.httpStatus),
  httpMethod: listOf(search.method),
  host: String(search.host ?? ''),
  route: String(search.route ?? ''),
  url: String(search.url ?? ''),
  min: search.min === undefined ? undefined : Number(search.min),
  max: search.max === undefined ? undefined : Number(search.max),
  ids: listOf(search.id),
});

const tracesSearchOf = (filters: TracesFilters): Record<string, string> => {
  const lists = {
    operation: filters.operation,
    client: filters.client,
    subgraph: filters.subgraph,
    status: filters.status,
    type: filters.type,
    code: filters.errorCode,
    httpStatus: filters.httpStatus,
    method: filters.httpMethod,
    id: filters.ids,
  };
  const texts = { host: filters.host, route: filters.route, url: filters.url };
  return {
    from: filters.range.from,
    to: filters.range.to,
    ...Object.fromEntries(
      Object.entries(lists)
        .filter(([, values]) => values.length > 0)
        .map(([key, values]) => [key, values.join(',')]),
    ),
    ...Object.fromEntries(Object.entries(texts).filter(([, value]) => value !== '')),
    ...(filters.min === undefined ? {} : { min: String(filters.min) }),
    ...(filters.max === undefined ? {} : { max: String(filters.max) }),
  };
};

const linkWith = (path: string, search: Record<string, string>): FixtureLink => ({
  href: `${path}?${new URLSearchParams(search).toString()}`,
  render: <Link to={path} search={search} />,
});

/** Stands in for a query: nothing to wait for, a wait, or a wait that ends in a failure. */
async function arrive(load: Load): Promise<void> {
  if (load === 'instant') {
    return;
  }
  await new Promise(resolve => setTimeout(resolve, 1500));
  if (load === 'fails') {
    throw new Error('The request failed.');
  }
}

/** The root: this preview's own address bar over whatever route is showing. */
function Frame(): ReactElement {
  const router = useRouter();
  const pathname = useRouterState({ select: state => state.location.pathname });

  return (
    <div className={styles.frame}>
      <div className={styles.bar}>
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          icon="caret-left"
          label="Back"
          onClick={() => router.history.back()}
        />
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          icon="caret-right"
          label="Forward"
          onClick={() => router.history.forward()}
        />
        <span className={styles.path}>{pathname}</span>
      </div>
      <Outlet />
    </div>
  );
}

const profilePath = '/profile-settings';
const instancePath = '/manage-instance';

/** The layout route: the shell, mounted once, around the Outlet. */
function Layout(): ReactElement {
  const navigate = useNavigate();
  const { admin } = rootRoute.useRouteContext();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const location = placeAt(pathname, organizationPlaces);
  const here = withCurrent(sidebars.organization, location.section, location.page);

  return (
    <FixtureShell
      scope="organization"
      onProfileSettings={() => void navigate({ to: profilePath })}
      onManageInstance={admin ? () => void navigate({ to: instancePath }) : undefined}
      place={{
        location,
        items: here.items.map(wire),
        footerItems: here.footerItems.map(wire),
        open: to => void navigate({ to: pathTo(to) }),
      }}
    >
      {() => <Outlet />}
    </FixtureShell>
  );
}

/** The project's layout route: the same shell at the project's scope, with the project's Sidebar. */
function ProjectLayout(): ReactElement {
  const navigate = useNavigate();
  const { admin } = rootRoute.useRouteContext();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const location = placeAt(pathname.slice(projectPath.length), projectPlaces);
  const here = withCurrent(sidebars.project, location.section);
  const wireProject = (entry: SidebarEntry): SidebarEntry => ({
    ...entry,
    ...link(inProject({ section: entry.label })),
  });

  return (
    <FixtureShell
      scope="project"
      onProfileSettings={() => void navigate({ to: profilePath })}
      onManageInstance={admin ? () => void navigate({ to: instancePath }) : undefined}
      place={{
        location,
        items: here.items.map(wireProject),
        footerItems: here.footerItems.map(wireProject),
        open: to => void navigate({ to: inProject(to) }),
      }}
    >
      {() => <Outlet />}
    </FixtureShell>
  );
}

/** The target's layout route. Only the target screens built so far have an address. */
function TargetLayout(): ReactElement {
  const navigate = useNavigate();
  const { admin } = rootRoute.useRouteContext();
  const { targetId = '' } = useParams({ strict: false });
  const pathname = useRouterState({ select: state => state.location.pathname });
  const search = useRouterState({ select: state => state.location.search as Search });
  const location = targetLocation(pathname, targetId);
  const here = withCurrent(sidebars.target, location.section, location.page);
  const nowhere: Pick<SidebarEntry, 'onClick'> = { onClick: event => event.preventDefault() };
  const wireTarget = (entry: SidebarEntry): SidebarEntry => {
    if (entry.label === 'Overview') {
      return { ...entry, ...link(targetPath(targetId)) };
    }
    if (entry.label === 'Traces') {
      return { ...entry, ...link(tracesPath(targetId)) };
    }
    if (entry.label === 'Lab') {
      return { ...entry, ...link(labPath(targetId)) };
    }
    if (entry.label === 'Settings') {
      return { ...entry, ...link(targetSettingsPath(targetId)) };
    }
    const pages = targetPages[entry.label];
    const first = pages?.[entry.pages?.[0]?.label ?? ''];
    // Between the Insights pages the range and the client filter stay.
    const go = (path: string) =>
      entry.label === 'Insights' && location.section === 'Insights'
        ? linkWith(path, insightsCarried(search))
        : link(path);
    return pages && first
      ? {
          ...entry,
          ...go(first(targetId)),
          pages: entry.pages?.map(page => {
            const path = pages[page.label];
            return path ? { ...page, ...go(path(targetId)) } : { ...page, ...nowhere };
          }),
        }
      : { ...entry, ...nowhere };
  };

  return (
    <FixtureShell
      scope="target"
      onProfileSettings={() => void navigate({ to: profilePath })}
      onManageInstance={admin ? () => void navigate({ to: instancePath }) : undefined}
      place={{
        location,
        items: here.items.map(wireTarget),
        footerItems: here.footerItems.map(wireTarget),
        open: to =>
          void navigate({
            to: (
              targetPages[to.section]?.[to.page ?? ''] ??
              Object.values(targetPages[to.section] ?? {})[0] ??
              (to.section === 'Traces'
                ? tracesPath
                : to.section === 'Lab'
                  ? labPath
                  : to.section === 'Settings'
                    ? targetSettingsPath
                    : targetPath)
            )(targetId),
          }),
      }}
    >
      {() => <Outlet />}
    </FixtureShell>
  );
}

function Missing(): ReactElement {
  const router = useRouter();
  const text = notHereText.page;
  return (
    <FixtureShell scope="organization">
      {({ toolbar }) => (
        <PageWide toolbar={toolbar}>
          <NotHere
            title={text.title}
            lede={text.lede}
            actions={text.actions.map(label => ({ label, onClick: () => router.history.back() }))}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

function Failed(): ReactElement {
  const router = useRouter();
  const text = notHereText['request failed'];
  return (
    <FixtureShell scope="organization">
      {({ toolbar }) => (
        <PageWide toolbar={toolbar}>
          <NotHere
            title={text.title}
            lede={text.lede}
            actions={[{ label: text.actions[0], onClick: () => void router.invalidate() }]}
          />
        </PageWide>
      )}
    </FixtureShell>
  );
}

const rootRoute = createRootRouteWithContext<{ load: Load; admin: boolean }>()({
  component: Frame,
  notFoundComponent: Missing,
});

const shellRoute = createRoute({ getParentRoute: () => rootRoute, id: 'shell', component: Layout });
const projectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: projectPath,
  component: ProjectLayout,
});
const targetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: `${projectPath}/targets/$targetId`,
  component: TargetLayout,
});

type At = 'ready' | 'loading' | 'failed';

/** The state a screen is in at each point of a route's load. */
const state = <S extends string>(at: At, ready: S, loading: S, failed: S): S =>
  ({ ready, loading, failed })[at];

// A leaf is a screen, and its pending and error components are that screen's own states, so the
// page layout is there from the first frame.
const leaf = (
  path: string,
  Screen: (props: { at: At }) => ReactElement,
  parent: typeof shellRoute | typeof projectRoute | typeof targetRoute = shellRoute,
) =>
  createRoute({
    getParentRoute: () => parent,
    path,
    loader: ({ context }) => arrive(context.load),
    component: () => <Screen at="ready" />,
    pendingComponent: () => <Screen at="loading" />,
    errorComponent: () => <Screen at="failed" />,
  });

const failedOrLoading = (at: At) => state(at, 'default', 'loading', 'couldn’t load');

const channelsPath = '/notifications/channels';
const supportPath = '/support';

function ChannelLeaf({ at }: { at: At }): ReactElement {
  const { channelId } = useParams({ strict: false });
  const navigate = useNavigate();
  // The channel's own state comes with it from nectar, so the ready state only names the page.
  return (
    <Channel
      key={channelId}
      channelId={channelId}
      onDeleted={() => void navigate({ to: channelsPath })}
      state={state(at, 'failing', 'loading', 'couldn’t load')}
      dialog="none"
      test="idle"
      deliveryOpen={false}
      backLink={link(channelsPath)}
    />
  );
}

function TicketLeaf({ loading }: { loading: boolean }): ReactElement {
  const { ticketId } = useParams({ strict: false });
  return (
    <Ticket state={loading ? 'loading' : 'open'} ticketId={ticketId} backLink={link(supportPath)} />
  );
}

const subscriptionPath = '/subscription';
const managePath = `${subscriptionPath}/manage`;

function SubscriptionLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  return (
    <Subscription
      state={state(at, 'pro', 'loading', 'couldn’t load')}
      usage="this month"
      dialog="none"
      moreInvoices
      onManage={() => void navigate({ to: managePath })}
    />
  );
}

function ManageLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  return (
    <ManageSubscription
      state={state(at, 'on pro', 'loading', 'couldn’t load')}
      backLink={link(subscriptionPath)}
      onLeave={() => void navigate({ to: subscriptionPath })}
    />
  );
}

/** Where Close goes: back to the page the person came from, or home when they opened this one. */
function useClose(): () => void {
  const router = useRouter();
  const navigate = useNavigate();
  return () =>
    router.history.canGoBack() ? router.history.back() : void navigate({ to: '/dashboard' });
}

function ProfileLeaf({ at }: { at: At }): ReactElement {
  return (
    <ProfileSettings
      state={state(at, 'default', 'loading', 'couldn’t load')}
      dialog="none"
      saveFails={false}
      onClose={useClose()}
    />
  );
}

function InstanceLeaf({ at }: { at: At }): ReactElement {
  return (
    <ManageInstance state={state(at, 'default', 'loading', 'couldn’t load')} onClose={useClose()} />
  );
}

function CompositionLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  return (
    <Composition
      state={state(at, 'production fails', 'loading', 'couldn’t load')}
      check="compatible"
      test="available"
      reportLink={link(reportPath)}
      onOpenReport={() => void navigate({ to: reportPath })}
      onOpenOverview={() => void navigate({ to: inProject({ section: 'Overview' }) })}
    />
  );
}

function ProjectSettingsLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const toProjects = () => void navigate({ to: '/projects' });
  return (
    <ProjectSettings
      state={failedOrLoading(at)}
      dialog="none"
      organizationSettingsLink={link('/settings/integrations')}
      onOpenComposition={() => void navigate({ to: compositionPath })}
      onOpenProjects={toProjects}
      onDeleted={toProjects}
    />
  );
}

/** Open Composition on the Legacy v1 warning, for the project screens that show it. */
function useOpenComposition(): () => void {
  const navigate = useNavigate();
  return () => void navigate({ to: compositionPath });
}

const projectLeaf = (path: string, Screen: (props: { at: At }) => ReactElement) =>
  leaf(path, Screen, projectRoute);

function ProjectOverviewLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  return (
    <ProjectOverview
      state={failedOrLoading(at)}
      view="list"
      rowLink={id => link(targetPath(id))}
      onCreated={slug => void navigate({ to: targetPath(slug) })}
      onOpenComposition={useOpenComposition()}
    />
  );
}

function TargetOverviewLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  // A target the fixtures know has a schema. Any other was created a moment ago.
  const known = projectTargets.some(target => target.id === targetId);
  return (
    <TargetOverview
      state={state(at, known ? 'default' : 'no schema', 'loading', 'couldn’t load')}
      target={targetId}
      linkTo={label =>
        label === targetOverview.history.link
          ? link(historyPath(targetId))
          : label === 'Connect a gateway'
            ? link(cdnPath(targetId))
            : undefined
      }
      onOpenComposition={useOpenComposition()}
      onOpenProject={() => void navigate({ to: inProject({ section: 'Overview' }) })}
    />
  );
}

function SchemaOverviewLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  return (
    <SchemaOverview
      state={failedOrLoading(at)}
      status="all"
      view="list"
      typeLink={name => link(typePath(targetId, name))}
      onTypePick={name => void navigate({ to: typePath(targetId, name) })}
      onOpenComposition={useOpenComposition()}
      onViewPick={view => (view === 'sdl' ? void navigate({ to: sdlPath(targetId) }) : undefined)}
    />
  );
}

function SchemaTypeLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', typeName = '' } = useParams({ strict: false });
  // The selected field or argument is part of the address: `?selected=reviews.after`.
  const selected = useRouterState({
    select: state => (state.location.search as { selected?: string }).selected,
  });
  const path = typePath(targetId, typeName);
  return (
    <SchemaType
      typeName={typeName}
      selected={selected}
      state={failedOrLoading(at)}
      status="all"
      view="list"
      typeLink={name => link(typePath(targetId, name))}
      onTypePick={name => void navigate({ to: typePath(targetId, name) })}
      selectLink={id => ({
        href: id ? `${path}?selected=${encodeURIComponent(id)}` : path,
        render: <Link to={path} search={id ? { selected: id } : {}} resetScroll={false} />,
      })}
      onBrowse={() => void navigate({ to: schemaPath(targetId) })}
      onOpenComposition={useOpenComposition()}
      sdlLink={coordinate => {
        const search: Record<string, string> = coordinate.includes('.')
          ? { selected: coordinate }
          : { reveal: coordinate };
        return {
          href: `${sdlPath(targetId)}?${new URLSearchParams(search)}`,
          render: <Link to={sdlPath(targetId)} search={search} />,
        };
      }}
      onViewPick={view =>
        view === 'sdl'
          ? void navigate({ to: sdlPath(targetId), search: { reveal: typeName } })
          : undefined
      }
    />
  );
}

function SchemaSdlLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  // The selected field is part of the address, as a schema coordinate: `?selected=User.fullName`.
  // `reveal` is the definition to scroll to on arriving from a type's page.
  const { selected, reveal } = useRouterState({
    select: state => state.location.search as { selected?: string; reveal?: string },
  });
  const path = sdlPath(targetId);
  return (
    <SchemaSdl
      state={failedOrLoading(at)}
      project="federation"
      selected={selected}
      reveal={reveal ?? selected}
      onSelect={coordinate =>
        void navigate({
          to: path,
          search: coordinate ? { selected: coordinate } : {},
          replace: true,
          resetScroll: false,
        })
      }
      typeLink={name => link(typePath(targetId, name))}
      onViewPick={view => {
        if (view === 'sdl') {
          return;
        }
        // Back to the type the selected field is on, with that field selected.
        const [type, field] = (selected ?? reveal ?? '').split('.');
        void navigate(
          type
            ? { to: typePath(targetId, type), search: field ? { selected: field } : {} }
            : { to: schemaPath(targetId) },
        );
      }}
      onOpenComposition={useOpenComposition()}
    />
  );
}

function HistoryVersionsLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  return (
    <HistoryVersions
      state={failedOrLoading(at)}
      project="federation"
      versionLink={id => link(versionPath(targetId, id))}
      onVersionOpen={id => void navigate({ to: versionPath(targetId, id) })}
    />
  );
}

function HistoryVersionLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', versionId = '' } = useParams({ strict: false });
  // The tab and the subgraph it shows are part of the address: `?tab=subgraphs&subgraph=users`.
  const { tab, subgraph } = useRouterState({
    select: state => state.location.search as { tab?: VersionTab; subgraph?: string },
  });
  const path = versionPath(targetId, versionId);
  const go = (search: Record<string, string>) =>
    void navigate({ to: path, search, replace: true, resetScroll: false });
  return (
    <HistoryVersion
      key={versionId}
      state={state(at, versionSceneOf(versionId), 'loading', 'couldn’t load')}
      project="federation"
      tab={tab}
      onTabChange={next => go(next === 'changes' ? {} : { tab: next })}
      subgraph={subgraph}
      onSubgraphChange={next => go({ tab: 'subgraphs', subgraph: next })}
      backLink={link(historyPath(targetId))}
      checkLink={link(checkPath(targetId, '90fe12a'))}
    />
  );
}

const insightsState = (at: At) => state(at, 'default', 'loading', 'couldn’t load');

/** What an Insights page takes from the address: its filters, and links that keep the range. */
function useInsights(page: keyof typeof insightsPages, under = ''): InsightsHostProps {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  const search = useRouterState({ select: state => state.location.search as Search });
  const carried = insightsCarried(search);
  const operations = insightsPages.Operations!(targetId);
  const clients = insightsPages.Clients!(targetId);
  return {
    filters: insightsFiltersOf(search),
    onFiltersChange: next =>
      void navigate({
        to: `${insightsPages[page]!(targetId)}${under}`,
        search: insightsSearchOf(next),
        replace: true,
        resetScroll: false,
      }),
    links: {
      overview: linkWith(insightsPath(targetId), carried),
      savedFilters: link(insightsPages['Saved filters']!(targetId)),
      operations: linkWith(operations, carried),
      clients: linkWith(clients, carried),
      operation: key => linkWith(`${operations}/${key}`, carried),
      client: name => linkWith(`${clients}/${encodeURIComponent(name)}`, carried),
    },
  };
}

function InsightsOverviewLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  return (
    <InsightsOverview
      {...useInsights('Overview')}
      state={insightsState(at)}
      requests="line"
      latency="line"
      traces
      onTracesOpen={({ from, min, max }) =>
        void navigate({
          to: tracesPath(targetId),
          search: tracesSearchOf({
            ...noTracesFilters,
            range: { from: toDateText(new Date(from)), to: toDateText(new Date(from)) },
            min,
            max,
          }),
        })
      }
    />
  );
}

// The Apps filters are part of the address: `?app=web-app&status=active&unused=1`.
const appsFiltersOf = (search: Search): AppsFilters => ({
  app: String(search.app ?? ''),
  status: listOf(search.status),
  unused: search.unused !== undefined,
});

function AppsLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  const search = useRouterState({ select: state => state.location.search as Search });
  return (
    <Apps
      state={state(at, 'default', 'loading', 'couldn’t load')}
      filters={appsFiltersOf(search)}
      onFiltersChange={next =>
        void navigate({
          to: appsPath(targetId),
          search: {
            ...(next.app === '' ? {} : { app: next.app }),
            ...(next.status.length === 0 ? {} : { status: next.status.join(',') }),
            ...(next.unused ? { unused: '1' } : {}),
          },
          replace: true,
          resetScroll: false,
        })
      }
      deploymentLink={(app, version) => link(`${appsPath(targetId)}/${app}/${version}`)}
      onPublishSchema={() => void navigate({ to: schemaPath(targetId) })}
    />
  );
}

function AppDeploymentLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', appName = '', version = '' } = useParams({ strict: false });
  // The operation filters are part of the address: `?field=User.fullName&q=wishlist`.
  const search = useRouterState({ select: state => state.location.search as Search });
  return (
    <AppDeployment
      state={state(at, 'default', 'loading', 'couldn’t load')}
      app={appName}
      version={version}
      filters={{ field: String(search.field ?? ''), operation: String(search.q ?? '') }}
      onFiltersChange={next =>
        void navigate({
          to: `${appsPath(targetId)}/${appName}/${version}`,
          search: {
            ...(next.field === '' ? {} : { field: next.field }),
            ...(next.operation === '' ? {} : { q: next.operation }),
          },
          replace: true,
          resetScroll: false,
        })
      }
      backLink={link(appsPath(targetId))}
      rulesLink={link(appsPages.Rules!(targetId))}
      insightsLink={operation => link(`${insightsPages.Operations!(targetId)}/${operation}`)}
    />
  );
}

function AppRulesLeaf({ at }: { at: At }): ReactElement {
  return <AppRules state={state(at, 'default', 'loading', 'couldn’t load')} />;
}

function TargetSettingsLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  return (
    <TargetSettings
      state={failedOrLoading(at)}
      dialog="none"
      onNewToken={() => void navigate({ to: `${projectPath}/access-tokens` })}
      onDeleted={() => void navigate({ to: inProject({ section: 'Overview' }) })}
    />
  );
}

// Lab keeps its own documents and runs, so the route has no loading state of its own.
function LabLeaf(): ReactElement {
  return <Lab view="browse" access="editor" endpoint="endpoint" schema="loaded" preflight />;
}

function TracesLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  const search = useRouterState({ select: state => state.location.search as Search });
  return (
    <Traces
      state={state(at, 'default', 'loading', 'couldn’t load')}
      filters={tracesFiltersOf(search)}
      onFiltersChange={next =>
        void navigate({
          to: tracesPath(targetId),
          search: tracesSearchOf(next),
          replace: true,
          resetScroll: false,
        })
      }
      traceLink={id => link(`${tracesPath(targetId)}/${id.slice(0, 8)}`)}
      onCreateToken={() => void navigate({ to: `${projectPath}/access-tokens` })}
      supportLink={link(supportPath)}
    />
  );
}

function TraceLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', traceId = '' } = useParams({ strict: false });
  // The selected span is part of the address: `?span=0.0.3.3`.
  const span = useRouterState({ select: state => (state.location.search as Search).span });
  return (
    <Trace
      state={state(at, 'default', 'loading', 'couldn’t load')}
      trace={traceId}
      span={span === undefined ? undefined : String(span)}
      onSpanChange={next =>
        void navigate({
          to: `${tracesPath(targetId)}/${traceId}`,
          search: next ? { span: next } : {},
          replace: true,
          resetScroll: false,
        })
      }
      backLink={link(tracesPath(targetId))}
      insightsLink={operation => link(`${insightsPages.Operations!(targetId)}/${operation}`)}
      tracesLink={(operation, errors) =>
        linkWith(tracesPath(targetId), { operation, ...(errors ? { status: 'error' } : {}) })
      }
    />
  );
}

function InsightsOperationsLeaf({ at }: { at: At }): ReactElement {
  return <InsightsOperations {...useInsights('Operations')} state={insightsState(at)} />;
}

function InsightsClientsLeaf({ at }: { at: At }): ReactElement {
  return <InsightsClients {...useInsights('Clients')} state={insightsState(at)} view="clients" />;
}

function AlertHistoryLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  // The range and the filters are part of the address: `?from=now-7d&to=now&severity=Critical`.
  const search = useRouterState({ select: state => state.location.search as Search });
  return (
    <AlertHistory
      state={failedOrLoading(at)}
      alertLink={id => link(alertPath(targetId, id))}
      onNewAlert={() => void navigate({ to: alertPath(targetId, 'new') })}
      filters={{
        severity: String(search.severity ?? 'all'),
        type: String(search.type ?? 'all'),
        range: { from: String(search.from ?? 'now-7d'), to: String(search.to ?? 'now') },
      }}
      onFiltersChange={next =>
        void navigate({
          to: alertsPath(targetId),
          search: {
            from: next.range.from,
            to: next.range.to,
            ...(next.severity === 'all' ? {} : { severity: next.severity }),
            ...(next.type === 'all' ? {} : { type: next.type }),
          },
          replace: true,
          resetScroll: false,
        })
      }
    />
  );
}

function AlertRulesLeaf({ at, sheet = false }: { at: At; sheet?: boolean }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  // Create alert on a saved filter opens the sheet with it picked: `?filter=checkout`.
  const filter = useRouterState({
    select: state => (state.location.search as Search).filter,
  });
  const rules = alertsPages.Rules!(targetId);
  return (
    <AlertRules
      state={failedOrLoading(at)}
      alertLink={id => link(alertPath(targetId, id))}
      sheet={sheet}
      onSheetClose={() => void navigate({ to: rules })}
      filter={filter === undefined ? undefined : String(filter)}
      channelsLink={link(channelsPath)}
      onNewAlert={() => void navigate({ to: alertPath(targetId, 'new') })}
      onCreated={name => {
        created.name = name;
        void navigate({ to: alertPath(targetId, 'created') });
      }}
    />
  );
}

// What each rule's page opens as: its state in the Rules list.
const alertStateOf: Record<string, 'firing' | 'normal' | 'paused'> = {
  'error-rate': 'firing',
  'checkout-p95': 'firing',
  'login-errors': 'paused',
};

// The alert the form last created. Its page is at `/alerts/created`.
const created = { name: '' };

function AlertLeaf({ at, editing = false }: { at: At; editing?: boolean }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', alertId = '' } = useParams({ strict: false });
  // The range is part of the address: `?range=24h`.
  const range = useRouterState({
    select: state => (state.location.search as Search).range,
  });
  const rules = alertsPages.Rules!(targetId);
  return (
    <Alert
      state={state(
        at,
        alertId === 'created' ? 'new' : (alertStateOf[alertId] ?? 'normal'),
        'loading',
        'couldn’t load',
      )}
      kind={alertId.startsWith('traffic') ? 'percent change' : 'latency'}
      alert={alertId}
      name={alertId === 'created' && created.name ? created.name : undefined}
      editLink={link(`${alertPath(targetId, alertId)}/edit`)}
      editing={editing}
      onEditClose={() => void navigate({ to: alertPath(targetId, alertId) })}
      range={range === undefined ? undefined : String(range)}
      onRangeChange={next =>
        void navigate({
          to: alertPath(targetId, alertId),
          search: { range: next },
          replace: true,
          resetScroll: false,
        })
      }
      backLink={link(rules)}
      channelsLink={link(channelsPath)}
      insightsLink={filter =>
        linkWith(
          insightsPath(targetId),
          insightsSearchOf(filter ? savedFilterFilters(filter) : savedFilterFilters('')),
        )
      }
      tracesLink={linkWith(tracesPath(targetId), { operation: 'checkout', min: '5000' })}
      onDeleted={() => void navigate({ to: rules })}
    />
  );
}

// The sheets have their own addresses, over the page they open from.
function NewAlertLeaf({ at }: { at: At }): ReactElement {
  return <AlertRulesLeaf at={at} sheet />;
}

function EditAlertLeaf({ at }: { at: At }): ReactElement {
  return <AlertLeaf at={at} editing />;
}

function SavedFiltersLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  return (
    <SavedFilters
      state={failedOrLoading(at)}
      onOpenInsights={() => void navigate({ to: insightsPath(targetId) })}
      viewLink={id => linkWith(insightsPath(targetId), insightsSearchOf(savedFilterFilters(id)))}
      alertLink={id => linkWith(alertPath(targetId, 'new'), { filter: id })}
    />
  );
}

function InsightsOperationLeaf({ at }: { at: At }): ReactElement {
  const { operationId = '' } = useParams({ strict: false });
  return (
    <InsightsOperation
      {...useInsights('Operations', `/${operationId}`)}
      state={insightsState(at)}
      kind="query"
      operation={operationId}
    />
  );
}

function InsightsClientLeaf({ at }: { at: At }): ReactElement {
  const { clientName = '' } = useParams({ strict: false });
  const host = useInsights('Clients', `/${encodeURIComponent(clientName)}`);
  // From a client's page the client goes along: its operations open narrowed to it.
  const search = { ...insightsSearchOf(host.filters!), client: clientName };
  const operations = host.links!.operations!.href.split('?')[0]!;
  return (
    <InsightsClient
      {...host}
      links={{
        ...host.links,
        operations: linkWith(operations, search),
        operation: key => linkWith(`${operations}/${key}`, search),
      }}
      state={insightsState(at)}
      client={clientName}
    />
  );
}

function ChecksLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  // The filters are part of the address: `?result=failed&subgraph=reviews&changes=1`.
  const search = useRouterState({
    select: state =>
      state.location.search as { result?: string; subgraph?: string; changes?: string | number },
  });
  return (
    <Checks
      state={failedOrLoading(at)}
      project="federation"
      filters={{
        result: search.result === 'failed' ? 'failed' : 'all',
        subgraph: search.subgraph ?? 'all',
        onlyChanges: search.changes !== undefined,
      }}
      onFiltersChange={next =>
        void navigate({
          to: checksPath(targetId),
          search: {
            ...(next.result === 'failed' ? { result: 'failed' } : {}),
            ...(next.subgraph === 'all' ? {} : { subgraph: next.subgraph }),
            ...(next.onlyChanges ? { changes: 1 } : {}),
          },
          replace: true,
          resetScroll: false,
        })
      }
      checkLink={id => link(checkPath(targetId, id))}
      rulesLink={link(checkRulesPath(targetId))}
    />
  );
}

function CheckRulesLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  const pages: Record<string, string> = {
    [checkRulesPage.composition.link]: compositionPath,
    [checkRulesPage.elsewhere.policy.link]: inProject({ section: 'Policy' }),
    [checkRulesPage.elsewhere.contracts.link]: contractsPath(targetId),
  };
  return (
    <CheckRules
      state={failedOrLoading(at)}
      project="federation"
      linkTo={label => (pages[label] ? link(pages[label]) : undefined)}
      onOpenReport={() => void navigate({ to: reportPath })}
    />
  );
}

function CheckLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', checkId = '' } = useParams({ strict: false });
  // The graph and the tab are part of the address: `?graph=public-api&tab=subgraph`.
  const search = useRouterState({
    select: state => state.location.search as { graph?: string; tab?: CheckTab },
  });
  const go = (next: { graph?: string; tab?: CheckTab }) => {
    const { graph, tab } = { ...search, ...next };
    void navigate({
      to: checkPath(targetId, checkId),
      search: {
        ...(graph && graph !== 'default' ? { graph } : {}),
        ...(tab && tab !== 'changes' ? { tab } : {}),
      },
      replace: true,
      resetScroll: false,
    });
  };
  return (
    <Check
      key={checkId}
      state={state(at, checkSceneOf(checkId), 'loading', 'couldn’t load')}
      project="federation"
      tab={search.tab}
      onTabChange={tab => go({ tab })}
      graph={search.graph}
      onGraphChange={graph => go({ graph })}
      backLink={link(checksPath(targetId))}
      rulesLink={link(checkRulesPath(targetId))}
      schemaLink={coordinate => ({
        ...link(typePath(targetId, coordinate.split('.')[0]!)),
      })}
      deploymentLink={(app, version, field) =>
        linkWith(`${appsPath(targetId)}/${app}/${version}`, { field })
      }
    />
  );
}

function ProposalsLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  return (
    <Proposals
      state={failedOrLoading(at)}
      project="federation"
      proposalLink={id => link(proposalPath(targetId, id))}
      onPropose={() => void navigate({ to: `${proposalsPath(targetId)}/new` })}
    />
  );
}

function ProposalLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', proposalId = '' } = useParams({ strict: false });
  // The tab and the subgraph it shows are part of the address: `?tab=schema&subgraph=users`.
  const { tab, subgraph } = useRouterState({
    select: state => state.location.search as { tab?: ProposalTab; subgraph?: string },
  });
  const path = proposalPath(targetId, proposalId);
  const go = (search: Record<string, string>) =>
    void navigate({ to: path, search, replace: true, resetScroll: false });
  return (
    <Proposal
      key={proposalId}
      state={state(at, proposalSceneOf(proposalId) ?? 'not found', 'loading', 'couldn’t load')}
      project="federation"
      tab={tab}
      onTabChange={next => go(next === 'changes' ? {} : { tab: next })}
      subgraph={subgraph}
      onSubgraphChange={next => go({ tab: 'schema', subgraph: next })}
      backLink={link(proposalsPath(targetId))}
      checkLink={id => link(checkPath(targetId, id))}
      onEdit={() => void navigate({ to: `${path}/edit` })}
    />
  );
}

function NewProposalLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  const list = proposalsPath(targetId);
  return (
    <EditProposal
      mode="new"
      state={state(at, 'nothing changed', 'loading', 'couldn’t load')}
      project="federation"
      backLink={link(list)}
      onDiscard={() => void navigate({ to: list })}
      // The fixtures can't keep a new proposal, so a save lands on the draft they hold.
      onSaved={() => void navigate({ to: proposalPath(targetId, proposalScenes.draft.id) })}
    />
  );
}

function EditProposalLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '', proposalId = '' } = useParams({ strict: false });
  const scene = proposalSceneOf(proposalId);
  const path = proposalPath(targetId, proposalId);
  if (!scene) {
    return (
      <Proposal state="not found" project="federation" backLink={link(proposalsPath(targetId))} />
    );
  }
  return (
    <EditProposal
      key={proposalId}
      mode="edit"
      proposal={scene}
      state={state(at, 'default', 'loading', 'couldn’t load')}
      project="federation"
      backLink={link(path)}
      onDiscard={() => void navigate({ to: path })}
      onSaved={() => void navigate({ to: path })}
    />
  );
}

function ContractsLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  return (
    <Contracts
      state={failedOrLoading(at)}
      onConnect={graph => void navigate({ to: cdnPath(targetId), search: { graph } })}
    />
  );
}

function SchemaNotificationsLeaf({ at }: { at: At }): ReactElement {
  return (
    <SchemaNotificationsPage
      state={failedOrLoading(at)}
      channelLink={id => link(`${channelsPath}/${id}`)}
      channelsLink={link(channelsPath)}
    />
  );
}

function CdnLeaf({ at }: { at: At }): ReactElement {
  const navigate = useNavigate();
  const { targetId = '' } = useParams({ strict: false });
  // The graph and the gateway are part of the address: `?graph=public-api&gateway=apollo-router`.
  const search = useRouterState({
    select: state => state.location.search as { graph?: string; gateway?: CdnGateway },
  });
  const go = (next: { graph?: string; gateway?: CdnGateway }) => {
    const { graph, gateway } = { ...search, ...next };
    void navigate({
      to: cdnPath(targetId),
      search: {
        ...(graph && graph !== defaultGraph ? { graph } : {}),
        ...(gateway && gateway !== 'hive-gateway' ? { gateway } : {}),
      },
      replace: true,
      resetScroll: false,
    });
  };
  return (
    <Cdn
      state={failedOrLoading(at)}
      project="federation"
      graph={search.graph}
      onGraphChange={graph => go({ graph })}
      gateway={search.gateway}
      onGatewayChange={gateway => go({ gateway })}
      versionLink={link(versionPath(targetId, '8f3a2c1'))}
    />
  );
}

const targetTree = targetRoute.addChildren([
  leaf('/overview', TargetOverviewLeaf, targetRoute),
  leaf('/schema', SchemaOverviewLeaf, targetRoute),
  leaf('/schema/sdl', SchemaSdlLeaf, targetRoute),
  leaf('/schema/$typeName', SchemaTypeLeaf, targetRoute),
  leaf('/history', HistoryVersionsLeaf, targetRoute),
  leaf('/history/$versionId', HistoryVersionLeaf, targetRoute),
  leaf('/checks', ChecksLeaf, targetRoute),
  leaf('/checks/rules', CheckRulesLeaf, targetRoute),
  leaf('/checks/$checkId', CheckLeaf, targetRoute),
  leaf('/insights', InsightsOverviewLeaf, targetRoute),
  leaf('/insights/operations', InsightsOperationsLeaf, targetRoute),
  leaf('/insights/clients', InsightsClientsLeaf, targetRoute),
  leaf('/insights/saved-filters', SavedFiltersLeaf, targetRoute),
  leaf('/insights/operations/$operationId', InsightsOperationLeaf, targetRoute),
  leaf('/insights/clients/$clientName', InsightsClientLeaf, targetRoute),
  leaf('/apps', AppsLeaf, targetRoute),
  leaf('/apps/rules', AppRulesLeaf, targetRoute),
  leaf('/apps/$appName/$version', AppDeploymentLeaf, targetRoute),
  leaf('/settings', TargetSettingsLeaf, targetRoute),
  leaf('/lab', LabLeaf, targetRoute),
  leaf('/traces', TracesLeaf, targetRoute),
  leaf('/traces/$traceId', TraceLeaf, targetRoute),
  leaf('/alerts', AlertHistoryLeaf, targetRoute),
  leaf('/alerts/rules', AlertRulesLeaf, targetRoute),
  leaf('/alerts/new', NewAlertLeaf, targetRoute),
  leaf('/alerts/$alertId', AlertLeaf, targetRoute),
  leaf('/alerts/$alertId/edit', EditAlertLeaf, targetRoute),
  leaf('/contracts', ContractsLeaf, targetRoute),
  leaf('/notifications', SchemaNotificationsLeaf, targetRoute),
  leaf('/cdn', CdnLeaf, targetRoute),
  leaf('/proposals', ProposalsLeaf, targetRoute),
  leaf('/proposals/new', NewProposalLeaf, targetRoute),
  leaf('/proposals/$proposalId', ProposalLeaf, targetRoute),
  leaf('/proposals/$proposalId/edit', EditProposalLeaf, targetRoute),
]);

function ProjectPolicyLeaf({ at }: { at: At }): ReactElement {
  return <ProjectPolicy state={failedOrLoading(at)} onOpenComposition={useOpenComposition()} />;
}

function ProjectTokensLeaf({ at }: { at: At }): ReactElement {
  return (
    <ProjectTokens
      state={failedOrLoading(at)}
      dialog="none"
      step="details"
      createFails={false}
      onOpenComposition={useOpenComposition()}
    />
  );
}

const projectTree = projectRoute.addChildren([
  projectLeaf('/overview', ProjectOverviewLeaf),
  projectLeaf('/composition', CompositionLeaf),
  // The report has no loading or couldn't-load state of its own: it opens on a report.
  projectLeaf('/composition/upgrade-report', () => (
    <Report state="fails" backLink={link(compositionPath)} />
  )),
  projectLeaf('/policy', ProjectPolicyLeaf),
  projectLeaf('/access-tokens', ProjectTokensLeaf),
  projectLeaf('/settings', ProjectSettingsLeaf),
]);

// These two have no Header and no Sidebar, so they sit beside the shell, not in it.
const outside = (path: string, Screen: (props: { at: At }) => ReactElement, adminOnly = false) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    loader: async ({ context }) => {
      // Someone who isn't an instance admin gets the ordinary Not here page.
      if (adminOnly && !context.admin) {
        throw notFound();
      }
      await arrive(context.load);
    },
    component: () => <Screen at="ready" />,
    pendingComponent: () => <Screen at="loading" />,
    errorComponent: () => <Screen at="failed" />,
  });

const shellTree = shellRoute.addChildren([
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/dashboard',
    component: () => <OrgDashboard />,
  }),
  leaf('/projects', ({ at }) => (
    <Projects
      state={failedOrLoading(at)}
      view="list"
      form="closed"
      formState="empty"
      rowLink={() => link(inProject({ section: 'Overview' }))}
    />
  )),
  leaf('/membership/members', ({ at }) => <Members state={failedOrLoading(at)} dialog="none" />),
  leaf('/membership/roles', ({ at }) => (
    <Roles state={failedOrLoading(at)} dialog="none" step="details" saveFails={false} />
  )),
  leaf('/membership/groups', ({ at }) => <Groups state={failedOrLoading(at)} dialog="none" />),
  leaf('/membership/invitations', ({ at }) => (
    <Invitations state={failedOrLoading(at)} dialog="none" />
  )),
  leaf('/policy', ({ at }) => <Policy state={failedOrLoading(at)} />),
  leaf('/activity/activity', ({ at }) => <Activity state={failedOrLoading(at)} filter="all" />),
  leaf('/activity/audit-log', ({ at }) => <AuditLog state={failedOrLoading(at)} />),
  leaf(channelsPath, ({ at }) => (
    <Channels
      state={failedOrLoading(at)}
      dialog="none"
      form="empty"
      slackConnected
      rowLink={id => link(`${channelsPath}/${id}`)}
    />
  )),
  leaf(`${channelsPath}/$channelId`, ChannelLeaf),
  leaf('/notifications/email-deliveries', ({ at }) => (
    <EmailDeliveries state={state(at, 'default', 'loading', 'unavailable')} />
  )),
  leaf('/access-tokens', ({ at }) => (
    <AccessTokens state={failedOrLoading(at)} dialog="none" step="details" createFails={false} />
  )),
  leaf('/settings/general', ({ at }) => (
    <General state={state(at, 'owner', 'loading', 'couldn’t load')} dialog="none" />
  )),
  leaf('/settings/integrations', ({ at }) => (
    <Integrations state={state(at, 'connected', 'loading', 'couldn’t load')} dialog="none" />
  )),
  leaf('/settings/single-sign-on', ({ at }) => (
    <SingleSignOn
      state={state(at, 'connected', 'loading', 'couldn’t load')}
      dialog="none"
      saveFails={false}
    />
  )),
  leaf(supportPath, ({ at }) => (
    <Support
      state={failedOrLoading(at)}
      newTicket="closed"
      more={false}
      rowLink={id => link(`${supportPath}/${id}`)}
    />
  )),
  leaf(subscriptionPath, SubscriptionLeaf),
  leaf(managePath, ManageLeaf),
  // A ticket has no couldn't-load state of its own, so a failed load is the page-level one.
  leaf(`${supportPath}/$ticketId`, ({ at }) =>
    at === 'failed' ? <Failed /> : <TicketLeaf loading={at === 'loading'} />,
  ),
]);

const routeTree = rootRoute.addChildren([
  shellTree,
  projectTree,
  targetTree,
  outside(profilePath, ProfileLeaf),
  outside(instancePath, InstanceLeaf, true),
]);

const routerAt = (path: string) =>
  createRouter({
    routeTree,
    // Foundry's own router has the address bar, so this one keeps its history in memory.
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { load: 'instant', admin: true },
    defaultPendingMs: 0,
    defaultPendingMinMs: 0,
    defaultGcTime: 0,
    scrollRestoration: false,
  });

export function Routed({
  load,
  admin = true,
  startAt,
  ...session
}: {
  load: Load;
  admin?: boolean;
  startAt: string;
} & SessionValues): ReactElement {
  useSession(session);
  const router = useMemo(() => routerAt(startAt), [startAt]);
  return (
    <ToastProvider labels={toastLabels}>
      <RouterProvider router={router} context={{ load, admin }} />
    </ToastProvider>
  );
}

/**
 * The shell as a layout route and every organization screen as a leaf route, on TanStack Router,
 * with layout routes for a project's and a target's screens, and Profile settings and Manage
 * instance outside the shell. `load` makes every route wait or
 * fail, `admin` is whether the person is an instance admin, and `startAt` is the address it opens on.
 * `viewAs` answers as another member of acme, and flipping `reset` forgets what was changed.
 */
export const Routes = createPreview({
  layout: 'fullscreen',
  controls: defineControls({
    load: { type: 'radio', options: loads, default: 'instant' },
    admin: { type: 'boolean', default: true },
    startAt: { type: 'text', default: '/dashboard' },
    ...sessionControls,
  }),
  render: values => <Routed key={values.startAt} {...values} />,
});
