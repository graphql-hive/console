import { useState, type ReactElement } from 'react';
import { Bars } from '../bars/bars';
import { Block, type BlockProps } from '../block/block';
import {
  dayTicks,
  formatCompact,
  formatTime,
  latencyHeat,
  requestsHourly,
  valueTicks,
} from '../fixtures/charts';
import {
  clientShares,
  clientVersionShares,
  formatLatency,
  formatSeconds,
  heatCellPeak,
  heatRowStep,
  insightsHead,
  insightsOperations,
  latencyHistogram,
  latencyPercentiles,
  latencyStats,
  requestsPeak,
  requestsSixHourly,
  trafficStats,
  type InsightsOperation,
} from '../fixtures/insights';
import { blockLabels, cardStyleOptions } from '../fixtures/labels';
import { Grid } from '../grid/grid';
import { Link } from '../link/link';
import { PageHead } from '../page-head/page-head';
import { SegmentedControl } from '../segmented-control/segmented-control';
import { Stat, type StatProps } from '../stat/stat';
import { Table, type TableColumn, type TableSort } from '../table/table';
import { TimeSeries, type TimeSeriesCell } from '../time-series/time-series';
import { InsightsBar } from './insights-bar';
import { insightsStyles } from './insights.css';

type InsightsBlockProps = Pick<BlockProps, 'label' | 'control' | 'description' | 'children'> & {
  /** The card style the block starts in. The pencil in its head changes it. */
  variant: NonNullable<BlockProps['variant']>;
};

// A block of the page, with the Card style menu behind its pencil.
function InsightsBlock({ variant, ...block }: InsightsBlockProps): ReactElement {
  const [style, setStyle] = useState<string>(variant);
  return (
    <Block
      {...block}
      variant={style as BlockProps['variant']}
      edit={{
        label: blockLabels.edit(block.label),
        items: [
          {
            type: 'radio',
            label: blockLabels.cardStyle,
            value: style,
            onValueChange: setStyle,
            options: cardStyleOptions,
          },
        ],
      }}
    />
  );
}

function Stats({ label, items }: { label: string; items: readonly StatProps[] }): ReactElement {
  return (
    <InsightsBlock variant="tray" label={label}>
      <Grid columns={4} gap={6}>
        {items.map(item => (
          <Stat key={String(item.label)} {...item} />
        ))}
      </Grid>
    </InsightsBlock>
  );
}

const weekTicks = dayTicks(requestsHourly.start, 7);

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number): { yMax: number; step: number } => {
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(nice => nice * power >= rough)! * power;
  return { yMax: step * 4, step };
};

function Requests(): ReactElement {
  const [unit, setUnit] = useState('requests');
  const [view, setView] = useState('line');
  const bars = view === 'bars';
  const minutes = unit === 'minute' ? (bars ? 360 : 60) : 1;
  const scale = (values: readonly number[]) => values.map(value => Math.round(value / minutes));
  const requests = scale(bars ? requestsSixHourly : requestsHourly.requests);
  const every = bars ? 6 : 1;
  const { yMax, step } = ceiling(Math.max(...requests));
  const peak = Math.floor(requestsPeak / every);
  const perHour = unit === 'minute' ? 'requests a minute' : 'requests in one hour';

  return (
    <InsightsBlock
      variant="panel"
      label="Requests over time"
      control={
        <div className={insightsStyles.controls}>
          <SegmentedControl
            aria-label="Count"
            size="sm"
            value={unit}
            onValueChange={setUnit}
            options={[
              { value: 'requests', label: 'Requests' },
              { value: 'minute', label: 'Per minute' },
            ]}
          />
          <SegmentedControl
            aria-label="Chart"
            size="sm"
            value={view}
            onValueChange={setView}
            options={[
              { value: 'line', label: 'Line' },
              { value: 'bars', label: 'Bars' },
            ]}
          />
        </div>
      }
    >
      <TimeSeries
        label="Requests over time, 11 to 17 Nov"
        kind={bars ? 'bars' : 'area'}
        series={[
          { label: 'Requests', color: 'accent', values: requests },
          ...(bars
            ? []
            : [
                {
                  label: 'Failed',
                  color: 'danger',
                  area: false,
                  values: scale(requestsHourly.failed),
                } as const,
              ]),
        ]}
        yMax={yMax}
        yTicks={valueTicks(yMax, step, formatCompact)}
        xTicks={weekTicks}
        formatPoint={index =>
          formatTime(requestsHourly.start + index * every * requestsHourly.step)
        }
        formatValue={formatCompact}
        bands={[{ from: 72 / every, to: 120 / every, label: 'Weekend · 14–15 Nov' }]}
        notes={
          bars
            ? undefined
            : [
                {
                  at: peak,
                  value: requests[peak],
                  title: 'Peak · 13 Nov 14:00',
                  detail: `${formatCompact(requests[peak]!)} ${perHour}`,
                },
              ]
        }
        legendNote="The weekend dip is normal for this graph."
      />
    </InsightsBlock>
  );
}

const pointAt = (index: number) =>
  formatTime(latencyPercentiles.start + index * latencyPercentiles.step);

const bucket = (index: number) =>
  `${formatLatency(index * latencyHistogram.step)} to ${formatLatency((index + 1) * latencyHistogram.step)}`;

const cellInWords = (cell: TimeSeriesCell) => {
  const from = requestsHourly.start + cell.column * 6 * requestsHourly.step;
  const latency = `${formatLatency(cell.row * heatRowStep)} to ${formatLatency((cell.row + 1) * heatRowStep)}`;
  const count = formatCompact(Math.round(cell.share * heatCellPeak));
  return `${formatTime(from)}, 6 hours · ${latency} · ${count} requests`;
};

function LatencyChart({ view }: { view: string }): ReactElement {
  if (view === 'histogram') {
    return (
      <TimeSeries
        label="Requests by how long they took, 11 to 17 Nov"
        kind="histogram"
        height="fill"
        series={[{ label: 'Requests', color: 'accent', values: latencyHistogram.counts }]}
        yMax={50_000}
        yTicks={valueTicks(50_000, 10_000, formatCompact)}
        xTicks={[0, 4, 8, 12, 16, 20, 24, 28].map(at => ({
          at: at / 28,
          label: formatSeconds(at * latencyHistogram.step),
        }))}
        formatPoint={bucket}
        formatValue={formatCompact}
        legend={false}
      />
    );
  }
  if (view === 'heatmap') {
    return (
      <TimeSeries
        {...latencyHeat}
        kind="heatmap"
        height="fill"
        label="Latency against time, 11 to 17 Nov"
        yTicks={[0, 3, 6, 9, 12].map(row => ({
          at: row / 12,
          label: formatSeconds(row * heatRowStep),
        }))}
        xTicks={weekTicks}
        formatCell={cellInWords}
      />
    );
  }
  return (
    <TimeSeries
      label="Latency by percentile, 11 to 17 Nov"
      height="fill"
      series={latencyPercentiles.series}
      yMax={20_000}
      yTicks={valueTicks(20_000, 5000, formatSeconds)}
      xTicks={weekTicks}
      formatPoint={pointAt}
      formatValue={formatLatency}
      notes={[
        {
          at: latencyPercentiles.spike,
          value: 17_200,
          title: '17.2s · 13 Nov 21:00',
          detail: '7ff8_CLI_SchemaCheckMutation',
        },
      ]}
    />
  );
}

function Latency(): ReactElement {
  const [view, setView] = useState('line');
  return (
    <InsightsBlock
      variant="open"
      label="Latency"
      description="How long operations took, by percentile. p99 is the slowest 1 in 100 requests, where users notice first."
      control={
        <SegmentedControl
          aria-label="Chart"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'line', label: 'Line' },
            { value: 'histogram', label: 'Histogram' },
            { value: 'heatmap', label: 'Heatmap' },
          ]}
        />
      }
    >
      <LatencyChart view={view} />
    </InsightsBlock>
  );
}

function Clients(): ReactElement {
  const [view, setView] = useState('clients');
  return (
    <InsightsBlock
      variant="open"
      label="Clients"
      description="Share of requests by client name. Send a name and version with each request to tell them apart."
      control={
        <SegmentedControl
          aria-label="Group by"
          size="sm"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'clients', label: 'Clients' },
            { value: 'versions', label: 'Versions' },
          ]}
        />
      }
    >
      <Bars items={view === 'versions' ? clientVersionShares : clientShares} />
      <div>
        <Link href="#">All 21 clients</Link>
      </div>
    </InsightsBlock>
  );
}

const operationKey = (row: InsightsOperation) => `${row.hash}_${row.name}`;
const mostRequests = Math.max(...insightsOperations.map(row => row.requests));

const latencyColumn = (key: 'p90' | 'p95' | 'p99'): TableColumn<InsightsOperation> => ({
  key,
  header: key,
  align: 'end',
  width: 72,
  font: 'code',
  sortable: true,
  value: row => formatLatency(row[key]),
});

const operationColumns: TableColumn<InsightsOperation>[] = [
  {
    key: 'name',
    header: 'Operation',
    kind: 'operation',
    sortable: true,
    width: 'minmax(12rem, 1fr)',
    operation: row => ({ hash: row.hash, name: row.name }),
  },
  {
    key: 'kind',
    header: 'Kind',
    width: 90,
    font: 'interface',
    tone: 'secondary',
    value: row => row.kind,
  },
  latencyColumn('p90'),
  latencyColumn('p95'),
  latencyColumn('p99'),
  {
    key: 'failureRate',
    header: 'Failure rate',
    align: 'end',
    width: 96,
    font: 'interface',
    sortable: true,
    tone: row => (row.failureRate >= 0.2 ? 'danger' : 'primary'),
    value: row => `${row.failureRate.toFixed(2)}%`,
  },
  {
    key: 'requests',
    header: 'Requests',
    align: 'end',
    width: 96,
    font: 'interface',
    sortable: true,
    value: row => formatCompact(row.requests),
  },
  {
    key: 'impact',
    header: 'Impact',
    align: 'end',
    width: 88,
    font: 'interface',
    sortable: true,
    value: row => formatCompact(row.impact),
  },
  {
    key: 'traffic',
    header: 'Traffic',
    kind: 'bar',
    width: 140,
    share: row => row.requests / mostRequests,
  },
];

const sorted = (sort: TableSort): InsightsOperation[] => {
  const key = sort.key as keyof InsightsOperation;
  const way = sort.direction === 'asc' ? 1 : -1;
  return [...insightsOperations].sort((a, b) => {
    const left = a[key];
    const right = b[key];
    return (
      way *
      (typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right)))
    );
  });
};

function Operations(): ReactElement {
  const [sort, setSort] = useState<TableSort>({ key: 'requests', direction: 'desc' });
  const [shown, setShown] = useState(8);
  const total = insightsOperations.length;
  const more = Math.min(25, total - shown);

  return (
    <InsightsBlock
      variant="tray"
      label="Operations"
      description="Sorted by requests. Impact is requests × p95, so it ranks what’s worth making faster. Click a row to see its clients, latency and the fields it touches."
    >
      <Table
        label="Operations"
        density="comfortable"
        columns={operationColumns}
        rows={sorted(sort).slice(0, shown)}
        rowKey={operationKey}
        rowHref={row => `#${operationKey(row)}`}
        sort={sort}
        onSortChange={setSort}
        footer={{
          text: `Showing ${shown} of ${total}`,
          action:
            more > 0
              ? { label: `Show ${more} more`, onClick: () => setShown(shown + more) }
              : undefined,
        }}
      />
    </InsightsBlock>
  );
}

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
        <Stats label="Traffic" items={trafficStats} />
        <Stats label="Latency & errors" items={latencyStats} />
      </Grid>
      <Requests />
      <Grid columns={2} gap={8}>
        <Latency />
        <Clients />
      </Grid>
      <Operations />
    </>
  );
}
