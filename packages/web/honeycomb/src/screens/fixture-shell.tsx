import { useState, type ReactElement, type ReactNode } from 'react';
import { AvatarButton } from '../avatar/avatar';
import { Button } from '../button/button';
import { ContextButton } from '../context-button/context-button';
import { contexts, links, organizations, user } from '../fixtures/account';
import type { Scope } from '../fixtures/navigation';
import { useFoundryTheme } from '../fixtures/use-foundry-theme';
import { usePlace, type Location } from '../fixtures/use-place';
import { Header, headerOffset } from '../header/header';
import { SearchTrigger } from '../search-trigger/search-trigger';
import { Sidebar } from '../sidebar/sidebar';
import { UserMenu, type UserMenuTheme } from '../user-menu/user-menu';
import * as styles from './shell.preview.css';

type FixtureShellProps = {
  scope: Scope;
  /** Marks unseen activity on the bell. */
  unseen?: boolean;
  /** The page area, given where the person is. */
  children: (location: Location) => ReactNode;
};

/** The Header and Sidebar on fixture data, for screen and flow previews. Not a component to ship. */
export function FixtureShell({ scope, unseen = false, children }: FixtureShellProps): ReactElement {
  const { location, collapsed, setCollapsed, items, footerItems } = usePlace(scope);
  const [theme, setTheme] = useState<UserMenuTheme>('system');
  const setFoundryTheme = useFoundryTheme();
  const [organization, setOrganization] = useState<string>(contexts.organization.project);
  const noop = () => {};

  return (
    <div className={styles.shell}>
      <Header
        homeHref="#home"
        context={
          <ContextButton
            {...contexts[scope]}
            {...(scope === 'organization' ? { project: organization } : {})}
          />
        }
        pins={<Button iconOnly variant="ghost" size="sm" icon="push-pin" label="Pins" />}
        search={<SearchTrigger keys={['⌘', 'K']}>Search or jump to…</SearchTrigger>}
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
            onSelect: () => setOrganization(name),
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
      <div className={styles.body}>
        <Sidebar
          label={scope}
          items={items}
          footerItems={footerItems}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          collapseKeys={['⌘', '\\']}
        />
        <main className={styles.main}>{children(location)}</main>
      </div>
    </div>
  );
}
