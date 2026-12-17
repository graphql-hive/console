import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { links, organizations, user } from '../../../fixtures/account';
import { userMenuLabels } from '../../../fixtures/labels';
import { AvatarButton } from '../../patterns/avatar/avatar';
import { ContextButton } from '../context-button/context-button';
import { SearchTrigger } from '../search-trigger/search-trigger';
import { UserMenu, type UserMenuTheme } from '../user-menu/user-menu';
import { Header, headerOffset } from './header';
import { headerPreviewStyles } from './header.preview.css';

export const nav: NavPath = 'Navigation/Header';

const places = {
  project: { project: 'storefront-api' },
  target: { project: 'storefront-api', target: 'production' },
  'target with a graph': { project: 'storefront-api', target: 'production', graph: 'default' },
} as const;

type Place = keyof typeof places;

function Bar({ place, unseen }: { place: Place; unseen: boolean }) {
  const [theme, setTheme] = useState<UserMenuTheme>('system');
  const [organization, setOrganization] = useState(organizations[0]);
  const noop = () => {};

  return (
    <div className={headerPreviewStyles.frame}>
      <Header
        homeHref="#home"
        homeLabel="Home"
        context={<ContextButton {...places[place]} />}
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
          labels={userMenuLabels}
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
          onThemeChange={setTheme}
          links={links}
          onSupport={noop}
          onLeaveOrganization={noop}
          onLogOut={noop}
        />
      </Header>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    place: {
      type: 'radio',
      options: Object.keys(places) as Place[],
      default: 'target with a graph',
    },
    unseen: { type: 'boolean', default: false },
  }),
  render: values => <Bar place={values.place} unseen={values.unseen} />,
});
