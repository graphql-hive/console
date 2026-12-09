import { createPreview, type NavPath } from 'react-foundry';
import { PageWide } from '../components/layouts/page/page';
import { FixtureShell } from '../screens/fixture-shell';
import { insightsBar, InsightsBlocks, insightsPageHead } from '../screens/target/insights/insights';

export const nav: NavPath = 'Flows/FilterAReport';

export const Insights = createPreview({
  layout: 'fullscreen',
  render: () => (
    <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Overview' }}>
      {chrome => (
        <PageWide {...chrome} head={insightsPageHead} bar={insightsBar}>
          <InsightsBlocks />
        </PageWide>
      )}
    </FixtureShell>
  ),
});
