import { createPreview, type NavPath } from 'react-foundry';
import { OrgDashboard } from '../screens/organization/dashboard/dashboard';

export const nav: NavPath = 'Flows/RearrangeDashboard';

export const Rearrange = createPreview({
  layout: 'fullscreen',
  render: () => <OrgDashboard />,
});
