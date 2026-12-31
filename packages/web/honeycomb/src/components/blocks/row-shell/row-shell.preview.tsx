import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Grid } from '@graphql-hive/honeycomb-primitives';
import { clientShares, latencyStats, trafficStats } from '../../../fixtures/insights';
import { Bars } from '../../data/bars/bars';
import { Stat, type StatProps } from '../../data/stat/stat';
import { RowShell, type RowShellColumn } from './row-shell';
import { blockPreviewStyles } from '../block/block.preview.css';

export const nav: NavPath = 'Blocks/RowShell';

const stat = (label: string, from: StatProps): Omit<RowShellColumn, 'size'> => ({
  label,
  children: <Stat {...from} />,
});

const clients: Omit<RowShellColumn, 'size'> = {
  label: 'Clients',
  meta: 'last 7 days',
  children: <Bars items={clientShares.slice(0, 3)} />,
  footer: { href: '#', children: 'All 21 clients' },
};

const traffic: Omit<RowShellColumn, 'size'> = {
  label: 'Traffic',
  children: (
    <Grid columns={2} gap={6}>
      {trafficStats.slice(0, 2).map(item => (
        <Stat key={item.label} {...item} />
      ))}
    </Grid>
  ),
};

const rows: Record<string, RowShellColumn[]> = {
  'M-S-S': [
    { ...clients, size: 'm' },
    { ...stat('Requests', trafficStats[0]!), size: 's' },
    { ...stat('Failure rate', latencyStats[3]!), size: 's' },
  ],
  'S-S-S-S': trafficStats.map(item => ({ ...stat(String(item.label), item), size: 's' as const })),
  'M-M': [
    { ...clients, size: 'm' },
    { ...traffic, size: 'm' },
  ],
};

export const Playground = createPreview({
  controls: defineControls({
    columns: { type: 'radio', options: ['M-S-S', 'S-S-S-S', 'M-M'], default: 'M-S-S' },
    loading: { type: 'boolean', default: false },
  }),
  render: ({ columns, loading }) => (
    <div className={blockPreviewStyles.page}>
      <RowShell
        label="This week"
        columns={rows[columns]!.map((column, index) => ({
          ...column,
          loading,
          skeleton: column.size === 'm' && index === 0 ? 'list' : 'stat',
        }))}
      />
    </div>
  ),
});

export const Columns = createPreview(() => (
  <div className={blockPreviewStyles.page}>
    {Object.entries(rows).map(([name, columns]) => (
      <RowShell key={name} label={name} columns={columns} />
    ))}
  </div>
));
