import { useState, type ReactElement, type ReactNode } from 'react';
import { AvatarButton } from '../avatar/avatar';
import { Button } from '../button/button';
import { CommandMenu } from '../command-menu/command-menu';
import { ContextButton } from '../context-button/context-button';
import { contexts, links, organizations, user } from '../fixtures/account';
import type { Scope } from '../fixtures/navigation';
import { docs, memberships, projectsOf } from '../fixtures/places';
import { everything, search, startingPins } from '../fixtures/search';
import { useFoundryTheme } from '../fixtures/use-foundry-theme';
import { usePlace, type Location } from '../fixtures/use-place';
import { Header, headerOffset } from '../header/header';
import { Navigator, type NavigatorPlace } from '../navigator/navigator';
import { SearchTrigger } from '../search-trigger/search-trigger';
import { Sidebar } from '../sidebar/sidebar';
import { UserMenu, type UserMenuTheme } from '../user-menu/user-menu';
import * as styles from './shell.preview.css';

type FixtureShellProps = {
  /** Where the person starts. The Navigator moves them from there. */
  scope: Scope;
  /** Marks unseen activity on the bell. */
  unseen?: boolean;
  /** The page area, given where the person is. */
  children: (location: Location, scope: Scope) => ReactNode;
};

const start = (scope: Scope): Partial<NavigatorPlace> =>
  scope === 'organization' ? {} : contexts[scope];

/** The Header and Sidebar on fixture data, for screen and flow previews. Not a component to ship. */
export function FixtureShell({ scope, unseen = false, children }: FixtureShellProps): ReactElement {
  const [organization, setOrganization] = useState<string>(contexts.organization.project);
  const [place, setPlace] = useState(() => start(scope));
  const [started, setStarted] = useState(scope);
  if (started !== scope) {
    setStarted(scope);
    setOrganization(contexts.organization.project);
    setPlace(start(scope));
  }
  const here: Scope = place.target ? 'target' : place.project ? 'project' : 'organization';
  const { location, collapsed, setCollapsed, items, footerItems } = usePlace(here);
  const [theme, setTheme] = useState<UserMenuTheme>('system');
  const setFoundryTheme = useFoundryTheme();
  const noop = () => {};
  const projects = projectsOf[organization] ?? [];
  const graphs =
    projects
      .find(project => project.name === place.project)
      ?.targets.find(target => target.name === place.target)?.graphs ?? [];
  const switchOrganization = (name: string) => {
    setOrganization(name);
    setPlace({});
  };
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [pins, setPins] = useState(startingPins);
  const openSearch = (text = '', onTab = 'all') => {
    setQuery(text);
    setTab(onTab);
    setSearching(true);
  };

  return (
    <div className={styles.shell}>
      <Header
        homeHref="#home"
        context={
          <Navigator
            trigger={
              place.project ? (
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
            organization={organization}
            organizations={memberships}
            onOrganizationChange={switchOrganization}
            onCreateOrganization={noop}
            projects={projects}
            current={place}
            onOpen={setPlace}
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
            pinned={{ count: pins.length, keys: ['⌘', 'P'], onOpen: noop }}
            searchKeys={['⌘', 'K']}
            onType={text => openSearch(text, 'places')}
          />
        }
        pins={<Button iconOnly variant="ghost" size="sm" icon="push-pin" label="Pins" />}
        search={
          <SearchTrigger keys={['⌘', 'K']} onClick={() => openSearch()}>
            Search or jump to…
          </SearchTrigger>
        }
      >
        <Button iconOnly variant="ghost" size="sm" icon="megaphone" label="Feedback" />
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          icon="bell"
          label={unseen ? 'Activity, new entries' : 'Activity'}
          dot={unseen}
        />
        <UserMenu
          trigger={<AvatarButton name={user.name} label="Account" />}
          sideOffset={headerOffset.sm}
          name={user.name}
          email={user.email}
          organizations={organizations.map(name => ({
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
      <CommandMenu
        open={searching}
        onOpenChange={setSearching}
        query={query}
        onQueryChange={setQuery}
        tabs={[
          { value: 'all', label: 'All' },
          { value: 'pinned', label: 'Pinned', count: pins.length },
          { value: 'places', label: 'Places' },
        ]}
        tab={tab}
        onTabChange={setTab}
        groups={search(organization, pins, query, tab)}
        onSelect={item =>
          setPlace(everything(organization).find(at => at.id === item.id)?.place ?? {})
        }
        onCopyLink={noop}
        onPinChange={(item, pinned) =>
          setPins(now => (pinned ? [...now, item.id] : now.filter(id => id !== item.id)))
        }
      />
      <div className={styles.body}>
        <Sidebar
          label={here}
          items={items}
          footerItems={footerItems}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          collapseKeys={['⌘', '\\']}
        />
        <main className={styles.main}>{children(location, here)}</main>
      </div>
    </div>
  );
}
