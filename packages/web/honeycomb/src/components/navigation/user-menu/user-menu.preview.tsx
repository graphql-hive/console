import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Text } from '@graphql-hive/honeycomb-primitives';
import { links, user } from '../../../fixtures/account';
import { userMenuLabels } from '../../../fixtures/labels';
import { AvatarButton } from '../../patterns/avatar/avatar';
import { UserMenu, type UserMenuTheme } from './user-menu';
import { foundationsStyles } from '../../../foundations/foundations.css';
import { userMenuPreviewStyles } from './user-menu.preview.css';

export const nav: NavPath = 'Navigation/UserMenu';

function Account({ full, admin }: { full: boolean; admin: boolean }) {
  const [theme, setTheme] = useState<UserMenuTheme>('system');
  const [last, setLast] = useState('Nothing chosen yet.');
  const say = (what: string) => () => setLast(what);

  return (
    <div className={foundationsStyles.page}>
      <div className={userMenuPreviewStyles.stage}>
        <UserMenu
          labels={userMenuLabels}
          trigger={<AvatarButton name={user.name} label="Account" />}
          name={user.name}
          email={user.email}
          onProfileSettings={full ? say('Profile settings') : undefined}
          theme={theme}
          onThemeChange={setTheme}
          links={links}
          onSupport={full ? say('Support') : undefined}
          onManageInstance={admin ? say('Manage Instance') : undefined}
          onLeaveOrganization={full ? say('Leave organization') : undefined}
          onLogOut={say('Log out')}
        />
      </div>
      <Text tone="tertiary">
        Theme: {theme}. Last action: {last}
      </Text>
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    account: { type: 'radio', options: ['full', 'restricted'], default: 'full' },
    admin: { type: 'boolean', default: false },
  }),
  render: values => <Account full={values.account === 'full'} admin={values.admin} />,
});
