import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Avatar } from '../avatar/avatar';
import { links, organizations, user } from '../fixtures/account';
import { Text } from '../text/text';
import { UserMenu, type UserMenuTheme } from './user-menu';
import * as foundations from '../foundations/foundations.css';
import * as preview from './user-menu.preview.css';

export const nav: NavPath = 'Navigation/UserMenu';

function Account({ full }: { full: boolean }) {
  const [theme, setTheme] = useState<UserMenuTheme>('system');
  const [organization, setOrganization] = useState(organizations[0]);
  const [last, setLast] = useState('Nothing chosen yet.');
  const say = (what: string) => () => setLast(what);

  return (
    <div className={foundations.page}>
      <div className={preview.stage}>
        <UserMenu
          trigger={
            <button type="button" aria-label="Account" className={preview.avatar}>
              <Avatar name={user.name} />
            </button>
          }
          name={user.name}
          email={user.email}
          organizations={
            full
              ? organizations.map(name => ({
                  name,
                  current: name === organization,
                  onSelect: () => setOrganization(name),
                }))
              : undefined
          }
          onCreateOrganization={say('Create organization')}
          onProfileSettings={full ? say('Profile settings') : undefined}
          theme={theme}
          onThemeChange={setTheme}
          links={links}
          onSupport={full ? say('Support') : undefined}
          onLeaveOrganization={full ? say('Leave organization') : undefined}
          onLogOut={say('Log out')}
        />
      </div>
      <Text tone="tertiary">
        Organization: {organization}. Theme: {theme}. Last action: {last}
      </Text>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    account: { type: 'radio', options: ['full', 'restricted'], default: 'full' },
  }),
  render: values => <Account full={values.account === 'full'} />,
});
