import { useState } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { sidebarLabels } from '../../../fixtures/labels';
import { sidebars, withCurrent, type Scope } from '../../../fixtures/navigation';
import { Sidebar } from './sidebar';
import { sidebarPreviewStyles } from './sidebar.preview.css';

export const nav: NavPath = 'Navigation/Sidebar';

const where = {
  organization: [
    'Dashboard',
    'Projects',
    'Membership › Roles',
    'Activity › Audit Log',
    'Notifications › Channels',
    'Settings › General',
    'Support',
  ],
  project: ['Overview', 'Composition', 'Policy', 'Settings'],
  target: [
    'Overview',
    'Schema › History',
    'Checks › Rules',
    'Insights › Operations',
    'Metric Alerts › Rules',
    'Settings',
  ],
} as const;

function Framed({ scope, current }: { scope: Scope; current: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const [section, page] = current.split(' › ');
  return (
    <div className={sidebarPreviewStyles.frame}>
      <Sidebar
        labels={sidebarLabels}
        label={scope}
        {...withCurrent(sidebars[scope], section ?? '', page)}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        collapseKeys={['⌘', '\\']}
      />
    </div>
  );
}

const render = (scope: Scope, current: string) => <Framed scope={scope} current={current} />;

export const Organization = createPreview({
  controls: defineControls({
    current: { type: 'select', options: [...where.organization], default: where.organization[0] },
  }),
  render: values => render('organization', values.current),
});

export const Project = createPreview({
  controls: defineControls({
    current: { type: 'select', options: [...where.project], default: where.project[0] },
  }),
  render: values => render('project', values.current),
});

export const Target = createPreview({
  controls: defineControls({
    current: { type: 'select', options: [...where.target], default: where.target[0] },
  }),
  render: values => render('target', values.current),
});
