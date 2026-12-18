import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { space } from '@graphql-hive/design-tokens';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { Shell } from '../components/layouts/page/page';
import {
  ActivityPanel,
  type ActivityFilter,
} from '../components/navigation/activity-panel/activity-panel';
import { CommandMenu } from '../components/navigation/command-menu/command-menu';
import { ContextButton } from '../components/navigation/context-button/context-button';
import type { FeedbackFormProps } from '../components/navigation/feedback-panel/feedback-form';
import { FeedbackPanel } from '../components/navigation/feedback-panel/feedback-panel';
import { Header, headerOffset } from '../components/navigation/header/header';
import {
  Navigator,
  type NavigatorPlace,
  type NavigatorView,
} from '../components/navigation/navigator/navigator';
import {
  PageToolbar,
  type PageToolbarProps,
} from '../components/navigation/page-toolbar/page-toolbar';
import { SearchTrigger } from '../components/navigation/search-trigger/search-trigger';
import { Sidebar } from '../components/navigation/sidebar/sidebar';
import { UserMenu, type UserMenuTheme } from '../components/navigation/user-menu/user-menu';
import { AvatarButton } from '../components/patterns/avatar/avatar';
import { contexts, links } from '../fixtures/account';
import {
  activityPanelLabels,
  chooseOrganizationLabel,
  commandMenuLabels,
  feedbackFormLabels,
  feedbackTitle,
  navigatorLabels,
  pageToolbarLabels,
  pinButtonLabels,
  sidebarLabels,
  userMenuLabels,
} from '../fixtures/labels';
import type { Scope } from '../fixtures/navigation';
import { nectar, useAnswer } from '../fixtures/nectar';
import { pageId, pageOf, scopeOf, type PinnedPage } from '../fixtures/pins';
import { docs } from '../fixtures/places';
import {
  MarkActivitySeenDocument,
  ShellActivityDocument,
  toShellActivity,
} from '../fixtures/queries/activity';
import { useShellPins } from '../fixtures/queries/pins';
import {
  ShellDocument,
  ShellPlacesDocument,
  toMemberships,
  toNavigatorProjects,
  toUser,
} from '../fixtures/queries/shell';
import { everything, search } from '../fixtures/search';
import { useFoundryTheme } from '../fixtures/use-foundry-theme';
import { home, usePlace, type Location } from '../fixtures/use-place';
import { useShortcut } from '../hooks/use-shortcut';
import { fixtureShellStyles } from './fixture-shell.css';

type FixtureShellProps = {
  /** Where the person starts. The Navigator moves them from there. */
  scope: Scope;
  /** The page they start on, the scope's first page by default. */
  startOn?: Location;
  /**
   * The organization the person is in, held by a page that asks for that organization's data.
   * Without it the shell starts in the first organization and keeps track itself.
   */
  organization?: string;
  onOrganizationChange?: (organization: string) => void;
  /** Told the project and target the person is in, whenever the Navigator moves them. */
  onPlaceChange?: (place: { project?: string; target?: string }) => void;
  /** Marks unseen activity on the bell. */
  unseen?: boolean;
  /**
   * The organization asked for isn't there. The Header asks for one, and there is no Sidebar, pins,
   * bell or page toolbar.
   */
  noOrganization?: boolean;
  /** The page's main action, in the PageToolbar. */
  action?: PageToolbarProps['action'];
  /** A second page action before the main one, such as Edit layout. */
  secondaryAction?: PageToolbarProps['secondaryAction'];
  /** In the main action's place, when the page has several steps and no main one. */
  menuAction?: PageToolbarProps['menuAction'];
  /** A form the page opens under the toolbar from its actions, such as a stage change. */
  form?: PageToolbarProps['form'];
  /** The actions of a mode the page is in, such as Edit layout. */
  modeActions?: PageToolbarProps['modeActions'];
} & (
  | {
      /**
       * The page, on one of the page layouts, given its PageToolbar and where the person is. It
       * goes in the `Shell`.
       */
      children: (page: FixturePage, location: Location, scope: Scope) => ReactNode;
      entry?: never;
    }
  | {
      /** A page that takes the Header itself and has no Shell: `PageEntry` with `chrome="header"`. */
      entry: (header: ReactElement) => ReactNode;
      children?: never;
    }
);

/** The PageToolbar for the page layout, and the organization the shell is in. */
export type FixturePage = { toolbar?: ReactElement; organization: string };

const start = (scope: Scope): Partial<NavigatorPlace> =>
  scope === 'organization' ? {} : contexts[scope];

// The person viewed as may not be in the organization asked for, so they land in one of theirs.
export function useTheirs(wanted: string): string {
  const theirs = toMemberships(useAnswer(ShellDocument)).map(membership => membership.name);
  return theirs.length === 0 || theirs.includes(wanted) ? wanted : theirs[0]!;
}

/**
 * The record a scene opened on, by id. It is held while the scene (`key`) is the same and the
 * record is still listed, so a change that moves it to another state does not move the page.
 */
export function useHeldId(
  key: string,
  picked: string | undefined,
  listed: readonly string[],
): string | undefined {
  const [held, setHeld] = useState({ key, id: picked });
  if (held.key === key && held.id !== undefined && listed.includes(held.id)) {
    return held.id;
  }
  if (held.key !== key || held.id !== picked) {
    setHeld({ key, id: picked });
  }
  return picked;
}

/**
 * The organization a screen asks nectar about, which starts as `start`. `shell` goes on the
 * screen's `FixtureShell`, so the Navigator moves it.
 */
export function useScreenOrganization(start = 'acme') {
  const [own, setOwn] = useState(start);
  const organization = useTheirs(own);
  return { organization, shell: { organization, onOrganizationChange: setOwn } };
}

/**
 * The project and target a screen asks nectar about, with its organization. They start as the
 * scope's drawn place and follow the Navigator. `shell` goes on the screen's `FixtureShell`.
 * Outside the place's own organization nectar has no such project, and the screen shows what it
 * shows for one that isn't there.
 */
export function useScreenPlace(scope: 'project' | 'target') {
  const { organization, shell } = useScreenOrganization();
  const [place, setPlace] = useState<{ project?: string; target?: string }>(contexts[scope]);
  return {
    organization,
    project: place.project ?? contexts[scope].project,
    target: place.target ?? contexts.target.target,
    shell: { ...shell, onPlaceChange: setPlace },
  };
}

/** A screen's place, to hand to a part of it that would otherwise hold a second one. */
export type ScreenPlace = ReturnType<typeof useScreenPlace>;

/**
 * The `Shell` with its Header and Sidebar on fixture data, and the PageToolbar for the page inside:
 * what a layout route is in the app. For screen and flow previews. Not a component to ship.
 */
export function FixtureShell({
  scope,
  startOn,
  organization: heldOrganization,
  onOrganizationChange,
  onPlaceChange,
  unseen = false,
  noOrganization = false,
  action,
  secondaryAction,
  menuAction,
  form,
  modeActions,
  children,
  entry,
}: FixtureShellProps): ReactElement {
  const [ownOrganization, setOwnOrganization] = useState<string>(contexts.organization.project);
  const organization = useTheirs(heldOrganization ?? ownOrganization);
  const setOrganization = (name: string) => {
    setOwnOrganization(name);
    onOrganizationChange?.(name);
  };
  const [place, setPlace] = useState<Partial<NavigatorPlace>>(() => start(scope));
  const [started, setStarted] = useState(scope);
  if (started !== scope) {
    setStarted(scope);
    setOwnOrganization(contexts.organization.project);
    setPlace(start(scope));
  }
  const here: Scope = place.target ? 'target' : place.project ? 'project' : 'organization';
  const told = useRef(onPlaceChange);
  told.current = onPlaceChange;
  useEffect(() => {
    told.current?.({ project: place.project, target: place.target });
  }, [place.project, place.target]);
  const {
    location,
    items,
    footerItems,
    collapsed,
    setCollapsed,
    open: openLocation,
  } = usePlace(here, startOn);
  const [theme, setTheme] = useState<UserMenuTheme>('system');
  const setFoundryTheme = useFoundryTheme();
  const noop = () => {};
  const account = useAnswer(ShellDocument);
  const user = toUser(account);
  const memberships = toMemberships(account);
  const places = useAnswer(ShellPlacesDocument, { organizationSlug: organization });
  const projects = toNavigatorProjects(places, nectar.now);
  const graphs =
    projects
      .find(project => project.name === place.project)
      ?.targets.find(target => target.name === place.target)?.graphs ?? [];
  const switchOrganization = (name: string) => {
    setOrganization(name);
    setPlace({});
  };
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [feedback, setFeedback] = useState<FeedbackFormProps['status']>('idle');
  const activity = toShellActivity(
    useAnswer(ShellActivityDocument, { organizationSlug: organization }),
    filter,
    nectar.now,
  );
  // The dot goes when the panel is opened, and comes back with the next thing nobody has seen.
  const [looked, setLooked] = useState({ unseen, organization, yes: false });
  if (looked.unseen !== unseen || looked.organization !== organization) {
    setLooked({ unseen, organization, yes: false });
  }
  const dot = !looked.yes && (unseen || activity.unseen);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const listed = everything(organization, projects);
  const pins = useShellPins(organization, places, listed);
  const page = pageId({ project: place.project, target: place.target, location });
  const goTo = (to: PinnedPage) => {
    setPlace({ project: to.project, target: to.target });
    openLocation(scopeOf(to), to.location);
  };
  // Where a pin or a search result goes: a page to that page, a place to the page the person is on.
  const openItem = (id: string) => {
    const pinned = pageOf(id);
    const found = [...listed, ...pins.pages].find(at => at.id === id);
    if (pinned) {
      goTo(pinned);
    } else if (found?.location) {
      goTo({ ...found.place, location: found.location });
    } else {
      setPlace(found?.place ?? {});
    }
  };
  const [navigating, setNavigating] = useState(false);
  const [view, setView] = useState<NavigatorView>('places');
  // When the Navigator last closed on Pinned, so the Pins button that closed it doesn't reopen it.
  const closedPins = useRef(0);
  const openPins = () => {
    if (Date.now() - closedPins.current > 300) {
      setView('pins');
      setNavigating(true);
    }
  };
  useShortcut(['⌘', 'P'], openPins);
  const openSearch = (text = '', onTab = 'all') => {
    setQuery(text);
    setTab(onTab);
    setSearching(true);
  };

  const header = (
    <Header
      homeHref="#home"
      homeLabel="Home"
      context={
        <Navigator
          labels={navigatorLabels}
          trigger={
            noOrganization ? (
              <ContextButton icon={contexts.organization.icon} project={chooseOrganizationLabel} />
            ) : place.project ? (
              <ContextButton
                project={place.project}
                target={place.target}
                graph={graphs.length > 1 ? place.graph : undefined}
              />
            ) : (
              <ContextButton icon={contexts.organization.icon} project={organization} />
            )
          }
          sideOffset={headerOffset.md}
          open={navigating}
          onOpenChange={next => {
            if (!next && view === 'pins') {
              closedPins.current = Date.now();
            }
            setNavigating(next);
            if (!next) {
              setView('places');
            }
          }}
          defaultView={view}
          organization={organization}
          organizations={memberships}
          onOrganizationChange={switchOrganization}
          onCreateOrganization={noop}
          projects={projects}
          current={place}
          onOpen={setPlace}
          onOpenOverview={next => {
            const scope = next.target ? 'target' : 'project';
            setPlace(next);
            openLocation(scope, home(scope));
          }}
          onPin={noop}
          onCreateProject={noop}
          allProjects={{
            href: '#projects',
            onClick: event => {
              event.preventDefault();
              setPlace({});
            },
          }}
          docs={docs}
          pins={pins.navigator({
            onOpen: pin => openItem(pin.id),
            onCopyLink: noop,
          })}
          searchKeys={['⌘', 'K']}
          onType={text => openSearch(text, 'places')}
        />
      }
      pins={
        noOrganization ? undefined : (
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon="push-pin"
            label="Pins"
            onClick={openPins}
          />
        )
      }
      search={
        <SearchTrigger keys={['⌘', 'K']} onClick={() => openSearch()}>
          Search or jump to…
        </SearchTrigger>
      }
    >
      <FeedbackPanel
        title={feedbackTitle}
        labels={feedbackFormLabels}
        trigger={<Button iconOnly variant="ghost" size="sm" icon="megaphone" label="Feedback" />}
        sideOffset={headerOffset.sm}
        alignOffset={-2 * (space[7] + space[3])}
        onOpenChange={open => {
          if (!open && feedback === 'sent') {
            setFeedback('idle');
          }
        }}
        status={feedback}
        onSend={() => {
          setFeedback('sending');
          setTimeout(() => setFeedback('sent'), 900);
        }}
        onSendMore={() => setFeedback('idle')}
        replyTo={user.email}
        publicIssueHref={({ kind, message }) =>
          `https://example.com/issues/new?${new URLSearchParams({ labels: kind, body: message })}`
        }
      />
      {noOrganization ? null : (
        <ActivityPanel
          labels={activityPanelLabels}
          trigger={
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              icon="bell"
              label={dot ? 'Activity, new entries' : 'Activity'}
              dot={dot}
            />
          }
          sideOffset={headerOffset.sm}
          // Lines the panel's end up with the avatar's, the end of the header.
          alignOffset={-(space[7] + space[3])}
          onOpenChange={open => {
            if (open) {
              setLooked(now => ({ ...now, yes: true }));
            }
          }}
          organization={organization}
          filter={filter}
          onFilterChange={setFilter}
          attention={activity.attention || undefined}
          now={activity.now}
          groups={activity.groups}
          onOpenEntry={entry => {
            const to = activity.destinations[entry.id];
            if (to) {
              goTo(to);
            }
          }}
          onMarkAllSeen={() =>
            nectar.mutate(MarkActivitySeenDocument, {
              input: { organization: { bySelector: { organizationSlug: organization } } },
            })
          }
          onSettings={noop}
          whatsNew={{ href: '#whats-new' }}
        />
      )}
      <UserMenu
        labels={userMenuLabels}
        trigger={<AvatarButton name={user.name} label="Account" />}
        sideOffset={headerOffset.sm}
        name={user.name}
        email={user.email}
        organizations={memberships.map(({ name }) => ({
          name,
          current: name === organization,
          onSelect: () => switchOrganization(name),
        }))}
        onCreateOrganization={noop}
        onProfileSettings={noop}
        theme={theme}
        onThemeChange={next => {
          setTheme(next);
          setFoundryTheme(next);
        }}
        links={links}
        onSupport={noop}
        onLeaveOrganization={noop}
        onLogOut={noop}
      />
    </Header>
  );
  const sidebar = (
    <Sidebar
      labels={sidebarLabels}
      label={here}
      items={items}
      footerItems={footerItems}
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      collapseKeys={['⌘', '\\']}
    />
  );
  const toolbar = (
    <PageToolbar
      labels={pageToolbarLabels}
      pin={{
        labels: pinButtonLabels,
        pinned: pins.ids.includes(page),
        page: location.page ?? location.section,
        place: [place.project, place.target].filter(Boolean).join(' / ') || organization,
        groups: pins.groups,
        group: pins.groupOf(page),
        onPinnedChange: next => pins.setPinned(page, next),
        onGroupChange: group => pins.move(page, group),
        onCreateGroup: name => pins.createGroupWith(name, page),
      }}
      onCopyLink={noop}
      action={action}
      secondaryAction={secondaryAction}
      menuAction={menuAction}
      form={form}
      modeActions={modeActions}
    />
  );

  return (
    <div className={fixtureShellStyles.shell}>
      {entry ? (
        entry(header)
      ) : (
        <Shell header={header} sidebar={noOrganization ? undefined : sidebar}>
          {children(noOrganization ? { organization } : { toolbar, organization }, location, here)}
        </Shell>
      )}
      <CommandMenu
        labels={commandMenuLabels}
        open={searching}
        onOpenChange={setSearching}
        query={query}
        onQueryChange={setQuery}
        tabs={[
          { value: 'all', label: 'All' },
          { value: 'pinned', label: 'Pinned', count: pins.ids.length },
          { value: 'places', label: 'Places' },
        ]}
        tab={tab}
        onTabChange={setTab}
        groups={search(organization, pins.ids, query, tab, pins.pages, projects)}
        onSelect={item => openItem(item.id)}
        onCopyLink={noop}
        onPinChange={(item, pinned) => pins.setPinned(item.id, pinned)}
      />
    </div>
  );
}
