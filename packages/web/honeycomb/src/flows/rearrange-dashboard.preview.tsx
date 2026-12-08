import { createPreview, type NavPath } from 'react-foundry';
import { OrgDashboard } from '../screens/dashboard';

export const nav: NavPath = 'Flows/RearrangeDashboard';

export const Rearrange = createPreview(() => <OrgDashboard />);
