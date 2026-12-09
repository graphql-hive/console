import { createPreview, type NavPath } from 'react-foundry';
import { OrgDashboard } from './dashboard';

export const nav: NavPath = 'Screens/Organization/Dashboard';

/** Figma's Screen / Org dashboard: the organization's home. */
export const Dashboard = createPreview({
  layout: 'fullscreen',
  render: () => <OrgDashboard />,
});

/** Figma's Org dashboard · Edit layout. */
export const EditLayout = createPreview({
  layout: 'fullscreen',
  render: () => <OrgDashboard startEditing />,
});
