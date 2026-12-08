import type { ReactElement, ReactNode } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Grid } from '../../../components/layouts/grid/grid';
import {
  ClientOperationsBlock,
  ClientsBlock,
  LatencyBlock,
  LatencyStatsBlock,
  OperationBlock,
  OperationsBlock,
  RequestsBlock,
  SavedFiltersBlock,
  SavedFiltersSummaryBlock,
  ThisClientBlock,
  TrafficBlock,
  VersionsBlock,
  type InsightsBlockState,
} from './insights-blocks';
import { blockPreviewStyles } from '../../../components/blocks/block/block.preview.css';

export const nav: NavPath = 'Blocks/InsightsBlocks';

const states: InsightsBlockState[] = ['populated', 'loading', 'error', 'empty'];
const state = { type: 'radio', options: states, default: 'populated' } as const;

function Page({ children }: { children: ReactNode }): ReactElement {
  return <div className={blockPreviewStyles.page}>{children}</div>;
}

/** The blocks of the Insights page for a target. */
export const Target = createPreview({
  controls: defineControls({ state, traces: { type: 'boolean', default: true } }),
  render: values => (
    <Page>
      <Grid columns={2} gap={8}>
        <TrafficBlock state={values.state} />
        <LatencyStatsBlock state={values.state} />
      </Grid>
      <RequestsBlock state={values.state} />
      <Grid columns={2} gap={8}>
        <LatencyBlock key={String(values.traces)} state={values.state} traces={values.traces} />
        <ClientsBlock state={values.state} />
      </Grid>
      <OperationsBlock state={values.state} />
    </Page>
  ),
});

/** The blocks of one operation's page. */
export const Operation = createPreview({
  controls: defineControls({
    state,
    kind: { type: 'radio', options: ['query', 'mutation', 'subscription'], default: 'query' },
  }),
  render: values => (
    <Page>
      <Grid columns={2} gap={8}>
        <OperationBlock state={values.state} kind={values.kind} />
        <ClientsBlock state={values.state} />
      </Grid>
    </Page>
  ),
});

/** The blocks of one client's page. */
export const Client = createPreview({
  controls: defineControls({ state }),
  render: values => (
    <Page>
      <ThisClientBlock state={values.state} />
      <RequestsBlock label="Activity" state={values.state} />
      <Grid columns={2} gap={8}>
        <ClientOperationsBlock state={values.state} />
        <VersionsBlock state={values.state} />
      </Grid>
    </Page>
  ),
});

/** The blocks of the Saved filters page. */
export const SavedFilters = createPreview({
  controls: defineControls({ state, open: { type: 'boolean', default: false } }),
  render: values => (
    <Page>
      <SavedFiltersSummaryBlock state={values.state} />
      <SavedFiltersBlock
        key={String(values.open)}
        state={values.state}
        open={values.open ? 'checkout' : undefined}
      />
    </Page>
  ),
});
