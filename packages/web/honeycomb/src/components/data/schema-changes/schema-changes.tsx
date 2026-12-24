import { useId, useState, type ReactElement, type ReactNode } from 'react';
import {
  CodeLabel,
  DisclosureCaret,
  Link,
  Row,
  SectionHead,
  Stack,
  type CodeLabelProps,
  type LinkProps,
} from '@graphql-hive/honeycomb-primitives';
import { Bars, type BarEntry } from '../bars/bars';
import { Table, type TableColumn } from '../table/table';
import { schemaChangesStyles as styles } from './schema-changes.css';

export type AffectedOperation = {
  /** The short hash. */
  hash: string;
  name: string;
  /** The targets it was seen in: "production, staging". */
  seenIn: string;
  /** The request count, already formatted: "7.9K". */
  requests: string;
  /** Its share of all requests, already formatted: "0.4%". */
  share: string;
};

/** What a change breaks, shown under its row when the row is open. */
export type SchemaChangeDetails = {
  /** Why it matters, in a sentence or two. */
  why?: ReactNode;
  /** The operations that select the coordinate, busiest first. */
  operations?: readonly AffectedOperation[];
  /** The clients that send them, with each one's share. */
  clients?: readonly BarEntry[];
  /**
   * The app deployments with operations that select the coordinate: each one's name, how many of
   * its operations do ("3 of 148"), and that share as the bar. A row links to the deployment.
   */
  deployments?: readonly BarEntry[];
  /** Where to look next: the usage in Insights, the coordinate in the schema. */
  links?: readonly LinkProps[];
};

export type SchemaChange = {
  /** The schema coordinate that changed: "Query.users(first:)". */
  coordinate: string;
  /** What happened to it: "Argument added". */
  change: ReactNode;
  /** How much the coordinate is used, at the row's end: "44.8K requests", "no usage". */
  usage?: string;
  /** `danger` for usage the change would break. */
  usageTone?: CodeLabelProps['tone'];
  /** Makes the row a button that opens these under it. */
  details?: SchemaChangeDetails;
};

export type SchemaChangesLabels = {
  /** The heading over a change's operations: "Affected operations". */
  operations: string;
  /** The heading over a change's clients: "Affected clients". */
  clients: string;
  /** The heading over a change's app deployments: "Affected app deployments". */
  deployments: string;
  columns: { operation: string; seenIn: string; requests: string; share: string };
};

export type SchemaChangesProps = {
  /** Names the list for assistive technology: "public-api changes". */
  label: string;
  changes: readonly SchemaChange[];
  /** The coordinates of the rows that start open. */
  defaultOpen?: readonly string[];
  /** Needed when a change has `details`. */
  labels?: SchemaChangesLabels;
};

const operationColumns = (
  labels: SchemaChangesLabels['columns'],
): TableColumn<AffectedOperation>[] => [
  {
    key: 'operation',
    header: labels.operation,
    kind: 'operation',
    operation: row => ({ hash: row.hash, name: row.name }),
  },
  {
    key: 'seenIn',
    header: labels.seenIn,
    width: 160,
    font: 'code',
    tone: 'secondary',
    value: row => row.seenIn,
  },
  {
    key: 'requests',
    header: labels.requests,
    width: 64,
    align: 'end',
    font: 'code',
    tone: 'primary',
    value: row => row.requests,
  },
  {
    key: 'share',
    header: labels.share,
    width: 56,
    align: 'end',
    font: 'code',
    tone: 'secondary',
    value: row => row.share,
  },
];

type DetailsProps = { id: string; details: SchemaChangeDetails; labels?: SchemaChangesLabels };

function SchemaChangeDetail({ id, details, labels }: DetailsProps): ReactElement {
  const { why, operations = [], clients = [], deployments = [], links = [] } = details;
  const side = clients.length > 0 || deployments.length > 0;
  return (
    <div id={id} className={styles.detail}>
      {why ? <p className={styles.why}>{why}</p> : null}
      {labels && (operations.length > 0 || side) ? (
        <Row gap={8} align="start" wrap>
          {operations.length > 0 ? (
            <div className={styles.operations}>
              <SectionHead label={labels.operations} />
              <Table
                label={labels.operations}
                columns={operationColumns(labels.columns)}
                rows={operations}
                rowKey={row => row.hash}
              />
            </div>
          ) : null}
          {side ? (
            <div className={styles.side}>
              {clients.length > 0 ? (
                <Stack gap={2}>
                  <SectionHead label={labels.clients} />
                  <Bars layout="stacked" items={clients} />
                </Stack>
              ) : null}
              {deployments.length > 0 ? (
                <Stack gap={2}>
                  <SectionHead label={labels.deployments} />
                  <Bars layout="stacked" items={deployments} />
                </Stack>
              ) : null}
            </div>
          ) : null}
        </Row>
      ) : null}
      {links.length > 0 ? (
        <Row gap={5} align="stretch" wrap>
          {links.map((link, index) => (
            <Link key={index} {...link} />
          ))}
        </Row>
      ) : null}
    </div>
  );
}

type ItemProps = { change: SchemaChange; startOpen: boolean; labels?: SchemaChangesLabels };

function SchemaChangeItem({ change, startOpen, labels }: ItemProps): ReactElement {
  const [open, setOpen] = useState(startOpen);
  const detailId = useId();
  const cells = (
    <>
      <DisclosureCaret open={!!change.details && open} />
      <span className={styles.coordinate}>{change.coordinate}</span>
      <span className={styles.change}>{change.change}</span>
      {change.usage ? <CodeLabel tone={change.usageTone}>{change.usage}</CodeLabel> : null}
    </>
  );
  if (!change.details) {
    return <li className={`${styles.item} ${styles.row}`}>{cells}</li>;
  }
  return (
    <li className={styles.item}>
      <button
        type="button"
        className={`${styles.row} ${styles.toggle}`}
        aria-expanded={open}
        aria-controls={open ? detailId : undefined}
        onClick={() => setOpen(!open)}
      >
        {cells}
      </button>
      {open ? <SchemaChangeDetail id={detailId} details={change.details} labels={labels} /> : null}
    </li>
  );
}

/**
 * Figma's SchemaChangeRow: the coordinates a schema change touched, one a row. A change with
 * `details` opens to what it breaks: the reason, the operations and clients that use it, and
 * where to look next. Any number of rows can be open.
 */
export function SchemaChanges({
  label,
  changes,
  defaultOpen = [],
  labels,
}: SchemaChangesProps): ReactElement {
  // Two changes can touch one coordinate, so the key counts which of them this is.
  const seen = new Map<string, number>();
  return (
    <ul className={styles.list} aria-label={label}>
      {changes.map(change => {
        const nth = seen.get(change.coordinate) ?? 0;
        seen.set(change.coordinate, nth + 1);
        return (
          <SchemaChangeItem
            key={`${change.coordinate}#${nth}`}
            change={change}
            startOpen={defaultOpen.includes(change.coordinate)}
            labels={labels}
          />
        );
      })}
    </ul>
  );
}
