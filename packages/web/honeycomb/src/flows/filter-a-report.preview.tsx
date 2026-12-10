import { createPreview, type NavPath } from 'react-foundry';
import { InsightsOverview } from '../screens/target/insights/overview.preview';

export const nav: NavPath = 'Flows/FilterAReport';

export const Insights = createPreview({
  layout: 'fullscreen',
  render: () => <InsightsOverview state="default" requests="line" latency="line" traces />,
});
