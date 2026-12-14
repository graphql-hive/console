import { useRef, type ReactElement, type ReactNode } from 'react';
import {
  Button,
  CodeLabel,
  Link,
  type ButtonAction,
  type LinkProps,
} from '@graphql-hive/honeycomb-primitives';
import { Bars, type BarEntry } from '../../data/bars/bars';
import { Table, type TableColumn } from '../../data/table/table';
import { TimeSeries, type TimeSeriesSeriesProps } from '../../data/time-series/time-series';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
import {
  RunResultPopover,
  type RunResultPopoverProps,
} from '../../patterns/run-sheet/run-result-popover';
import { Block } from '../block/block';
import { StatGroup, type StatGroupEntry } from '../stat-group/stat-group';
import {
  FederationTable,
  type FederationRow,
  type FederationTableLabels,
} from './federation-table';
import { tableStyles } from '../../data/table/table.css';
import { coordinateUsageStyles as styles } from './type-page.css';

export type CoordinateOperation = {
  hash: string;
  name: string;
  /** Already formatted: "7.9K". */
  requests: ReactNode;
  /** Its share of the coordinate's requests: "81%". */
  ofTotal: ReactNode;
  /** It needs variables before it can run, so Run opens a form. */
  needsVariables?: boolean;
};

export type CoordinateMetadata = { name: string; value: string; from: string };

/** The subgraph that publishes a coordinate. */
export type CoordinatePublisher = {
  subgraph: string;
  /** Beside the name, such as "subgraph · line 6 of its SDL". */
  note?: ReactNode;
  /** The coordinate's metadata pairs, such as "owner: accounts". */
  metadata?: readonly string[];
};

/** The line under a list that shows part of it: how much is showing, and a way to show more. */
export type CoordinateMore = { text: ReactNode; action?: ButtonAction };

export type CoordinateUsageLabels = {
  /** The headings, which name the coordinate: "Who uses User.fullName". */
  who: string;
  numbers: string;
  requests: string;
  resolutions: string;
  errorCodesOverTime: string;
  operations: string;
  clients: string;
  federation: string;
  metadata: string;
  errorCodes: string;
  publishedBy: string;
  /** The Operations headings. */
  operation: string;
  reqs: string;
  ofTotal: string;
  run: string;
  /** Run for an operation that needs variables first: "Run…". */
  runWithVariables: string;
  /** The Metadata headings. */
  name: string;
  value: string;
  from: string;
  federationTable: FederationTableLabels;
};

export type CoordinateUsageProps = {
  labels: CoordinateUsageLabels;
  /** `wide` sets the smaller parts side by side on a type's page; `column` stacks them, beside the SDL. */
  layout?: 'wide' | 'column';
  /** The inset surface behind the report on a field or an argument. A type's own usage has none. */
  tray?: boolean;
  /** Nothing is selected: the report is this message alone. */
  empty?: { title: ReactNode; body: ReactNode };
  /** Over the summary: the verdict in one sentence. */
  headline?: ReactNode;
  /** Under the first heading: what the coordinate is used by, in a sentence. */
  summary?: ReactNode;
  /** Under the summary, such as Try this field. */
  action?: ButtonAction;
  /** Beside the action: where to go from here, such as Open the type. */
  link?: LinkProps;
  stats?: readonly StatGroupEntry[];
  requestsChart?: TimeSeriesSeriesProps;
  /** Left out when the gateway reports no resolutions. */
  resolutionsChart?: TimeSeriesSeriesProps;
  errorCodesChart?: TimeSeriesSeriesProps;
  operations?: {
    rows: readonly CoordinateOperation[];
    onRun?: (operation: CoordinateOperation) => void;
    /**
     * The run under the Run button of the operation with this hash. A new `key` runs it again.
     */
    result?: { hash: string; key?: string } & Omit<RunResultPopoverProps, 'anchor'>;
    /** Why nothing can run, with where to fix it. Run is then disabled. */
    blocked?: { text: ReactNode; link?: LinkProps };
    more?: CoordinateMore;
  };
  clients?: { items: readonly BarEntry[]; more?: CoordinateMore };
  federation?: readonly FederationRow[];
  metadata?: readonly CoordinateMetadata[];
  errorCodes?: readonly BarEntry[];
  publishedBy?: CoordinatePublisher;
};

type RunCellProps = {
  label: string;
  blocked: boolean;
  onRun: () => void;
  result?: { key?: string } & Omit<RunResultPopoverProps, 'anchor'>;
};

function RunCell({ label, blocked, onRun, result }: RunCellProps): ReactElement {
  const anchor = useRef<HTMLSpanElement>(null);
  return (
    <span ref={anchor} className={tableStyles.actions}>
      <Button
        size="sm"
        variant="secondary"
        icon={blocked ? 'prohibit' : undefined}
        disabled={blocked}
        onClick={onRun}
      >
        {label}
      </Button>
      {result ? (
        <RunResultPopover
          key={result.key}
          anchor={anchor}
          open={result.open}
          onOpenChange={result.onOpenChange}
          label={result.label}
          apiary={result.apiary}
          openInLab={result.openInLab}
        />
      ) : null}
    </span>
  );
}

function PairItem({ pair }: { pair: string }): ReactElement {
  return (
    <li className={styles.pair}>
      <CodeLabel>{pair}</CodeLabel>
    </li>
  );
}

/**
 * Figma's CoordinateUsage: who uses a field, an argument, a member or a value, or the whole type
 * when no row is selected. Each part shows when it is given, so a coordinate nothing asked for is
 * the summary alone, and one without field-level metrics leaves out its resolutions and errors.
 * `layout="column"` is the SDL view's tray, 380 wide, where `empty` says nothing is selected.
 */
export function CoordinateUsage({
  labels,
  layout = 'wide',
  tray = true,
  empty,
  headline,
  summary,
  action,
  link,
  stats,
  requestsChart,
  resolutionsChart,
  errorCodesChart,
  operations,
  clients,
  federation,
  metadata,
  errorCodes,
  publishedBy,
}: CoordinateUsageProps): ReactElement {
  const root = tray ? `${styles.root} ${styles.tray}` : styles.root;
  if (empty) {
    return (
      <div className={root}>
        <div className={styles.empty}>
          <MenuEmptyState icon="cube" title={empty.title}>
            {empty.body}
          </MenuEmptyState>
        </div>
      </div>
    );
  }
  const halves = layout === 'column' ? styles.stacked : styles.halves;
  const blocked = operations?.blocked;
  const operationColumns: TableColumn<CoordinateOperation>[] = [
    {
      key: 'name',
      header: labels.operation,
      kind: 'operation',
      operation: row => ({ hash: row.hash, name: row.name }),
    },
    { key: 'requests', header: labels.reqs, align: 'end', width: 60, value: row => row.requests },
    {
      key: 'ofTotal',
      header: labels.ofTotal,
      align: 'end',
      width: 60,
      tone: 'tertiary',
      value: row => row.ofTotal,
    },
    {
      key: 'run',
      header: '',
      kind: 'custom',
      interactive: true,
      align: 'end',
      width: 64,
      render: row => (
        <RunCell
          label={row.needsVariables ? labels.runWithVariables : labels.run}
          blocked={blocked !== undefined}
          onRun={() => operations?.onRun?.(row)}
          result={operations?.result?.hash === row.hash ? operations.result : undefined}
        />
      ),
    },
  ];
  const metadataColumns: TableColumn<CoordinateMetadata>[] = [
    { key: 'name', header: labels.name, width: 96, tone: 'secondary', value: row => row.name },
    { key: 'value', header: labels.value, width: 158, value: row => row.value },
    {
      key: 'from',
      header: labels.from,
      kind: 'labels',
      labels: row => [{ label: row.from, icon: 'package' }],
    },
  ];

  const operationsBlock = operations ? (
    <Block label={labels.operations}>
      <div className={styles.operations}>
        {blocked ? (
          <div className={styles.note}>
            {blocked.text}
            {blocked.link ? <Link {...blocked.link} /> : null}
          </div>
        ) : null}
        <Table
          label={labels.operations}
          columns={operationColumns}
          rows={operations.rows}
          rowKey={row => row.hash}
          footer={operations.more}
        />
      </div>
    </Block>
  ) : null;
  const clientsBlock = clients ? (
    <Block label={labels.clients}>
      <div className={styles.clients}>
        <Bars items={clients.items} />
        {clients.more ? (
          <div className={tableStyles.footer.compact}>
            <span className={tableStyles.footerText}>{clients.more.text}</span>
            {clients.more.action ? (
              <Button
                size="sm"
                variant={clients.more.action.variant ?? 'secondary'}
                disabled={clients.more.action.disabled}
                onClick={clients.more.action.onClick}
              >
                {clients.more.action.label}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </Block>
  ) : null;
  const metadataBlock = metadata ? (
    <Block label={labels.metadata}>
      <Table
        label={labels.metadata}
        columns={metadataColumns}
        rows={metadata}
        rowKey={row => `${row.name} ${row.from}`}
      />
    </Block>
  ) : null;
  const errorCodesBlock = errorCodes ? (
    <Block label={labels.errorCodes}>
      <Bars items={errorCodes} />
    </Block>
  ) : null;

  return (
    <div className={root}>
      {headline || summary || action || link ? (
        <Block label={labels.who}>
          <div className={styles.who}>
            {headline ? <h3 className={styles.headline}>{headline}</h3> : null}
            {summary ? <p className={styles.summary}>{summary}</p> : null}
            {action || link ? (
              <div className={styles.actions}>
                {action ? (
                  <Button
                    size="sm"
                    variant={action.variant ?? 'secondary'}
                    icon={action.icon}
                    disabled={action.disabled}
                    onClick={action.onClick}
                  >
                    {action.label}
                  </Button>
                ) : null}
                {link ? <Link {...link} /> : null}
              </div>
            ) : null}
          </div>
        </Block>
      ) : null}
      {stats ? (
        <Block label={labels.numbers}>
          <StatGroup layout={layout === 'column' ? 'grid' : 'row'} items={stats} />
        </Block>
      ) : null}
      {requestsChart ? (
        <Block label={labels.requests}>
          <TimeSeries {...requestsChart} />
        </Block>
      ) : null}
      {resolutionsChart || errorCodesChart ? (
        <div className={halves}>
          {resolutionsChart ? (
            <Block label={labels.resolutions}>
              <TimeSeries {...resolutionsChart} />
            </Block>
          ) : null}
          {errorCodesChart ? (
            <Block label={labels.errorCodesOverTime}>
              <TimeSeries {...errorCodesChart} />
            </Block>
          ) : null}
        </div>
      ) : null}
      {operationsBlock || clientsBlock ? (
        <div className={halves}>
          {operationsBlock}
          {clientsBlock}
        </div>
      ) : null}
      {federation ? (
        <Block label={labels.federation}>
          <FederationTable labels={labels.federationTable} rows={federation} />
        </Block>
      ) : null}
      {metadataBlock && errorCodesBlock ? (
        <div className={halves}>
          {metadataBlock}
          {errorCodesBlock}
        </div>
      ) : (
        (metadataBlock ?? errorCodesBlock)
      )}
      {publishedBy ? (
        <Block label={labels.publishedBy}>
          <div className={styles.publishedBy}>
            <div className={styles.owner}>
              <CodeLabel icon="package">{publishedBy.subgraph}</CodeLabel>
              {publishedBy.note ? (
                <span className={styles.ownerNote}>{publishedBy.note}</span>
              ) : null}
            </div>
            {publishedBy.metadata && publishedBy.metadata.length > 0 ? (
              <ul className={styles.pairs}>
                {publishedBy.metadata.map(pair => (
                  <PairItem key={pair} pair={pair} />
                ))}
              </ul>
            ) : null}
          </div>
        </Block>
      ) : null}
    </div>
  );
}
