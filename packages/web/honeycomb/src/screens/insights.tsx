import type { ReactElement } from 'react';
import { insightsHead } from '../fixtures/insights';
import { Grid } from '../grid/grid';
import { PageHead } from '../page-head/page-head';
import { InsightsBar } from './insights-bar';
import {
  ClientsBlock,
  LatencyBlock,
  LatencyStatsBlock,
  OperationsBlock,
  RequestsBlock,
  TrafficBlock,
} from './insights-blocks';

/** The head of the Insights page. */
export const insightsPageHead = (
  <PageHead
    title={insightsHead.title}
    lede={insightsHead.lede}
    docsLink={{ href: '#', children: insightsHead.docs }}
  />
);

/** The controls of the Insights page. */
export const insightsBar = <InsightsBar />;

/** The blocks of the Insights page for a target, on fixture data. Not a component to ship. */
export function InsightsBlocks(): ReactElement {
  return (
    <>
      <Grid columns={2} gap={8}>
        <TrafficBlock />
        <LatencyStatsBlock />
      </Grid>
      <RequestsBlock />
      <Grid columns={2} gap={8}>
        <LatencyBlock />
        <ClientsBlock />
      </Grid>
      <OperationsBlock />
    </>
  );
}
