import { createPreview, type NavPath } from 'react-foundry';
import { PageWide } from '../../../components/layouts/page/page';
import { FixtureShell } from '../../fixture-shell';
import { insightsBar, InsightsBlocks, insightsPageHead } from './insights';

export const nav: NavPath = 'Screens/Target/Insights';

/** Figma's Screen / Insights: a target's traffic, on Page / Wide. */
export const Insights = createPreview({
  layout: 'fullscreen',
  render: () => (
    <FixtureShell scope="target" startOn={{ section: 'Insights', page: 'Overview' }}>
      {({ toolbar }) => (
        <PageWide toolbar={toolbar} head={insightsPageHead} bar={insightsBar}>
          <InsightsBlocks />
        </PageWide>
      )}
    </FixtureShell>
  ),
});
