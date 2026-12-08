import type { ReactElement, ReactNode } from 'react';
import { MenuEmptyState } from '../../floating/menu/menu-panel';
import { Link, type LinkProps } from '../../primitives/link/link';
import { SectionHead } from '../../primitives/section-head/section-head';
import { Bars, type BarEntry } from '../bars/bars';
import { CodeLabel } from '../code-label/code-label';
import { OperationList, type OperationEntry } from '../operation-list/operation-list';
import { Stat } from '../stat/stat';
import { coordinateUsagePanelStyles as styles } from './coordinate-usage-panel.css';

export type CoordinateUsagePanelLabels = {
  /** Over the coordinate, such as "Selected field". */
  selected: string;
  requests: string;
  clients: string;
  operations: string;
  publishedBy: string;
};

export type CoordinateUsage = {
  /** The schema coordinate, such as `User.fullName`. */
  name: string;
  /** The verdict in one sentence. */
  title: ReactNode;
  /** What follows from it. */
  body?: ReactNode;
  /** The three counts, already formatted: "9.7K". */
  requests: ReactNode;
  clients: ReactNode;
  operations: ReactNode;
  /** The clients that call it, by share. Leave out for a coordinate with no traffic. */
  clientItems?: readonly BarEntry[];
  /** The operations that select it. Leave out for a coordinate with no traffic. */
  operationItems?: readonly OperationEntry[];
  /** The subgraph that publishes it. Leave out on a project with one schema. */
  publishedBy?: {
    subgraph: string;
    /** Beside the name, such as "subgraph · line 6 of its SDL". */
    note?: ReactNode;
    /** The coordinate's metadata pairs, such as "owner: accounts". */
    metadata?: readonly string[];
  };
  /** Where to go from here, such as Open the type. */
  link?: LinkProps;
};

export type CoordinateUsagePanelProps = {
  labels: CoordinateUsagePanelLabels;
  /** The selected coordinate. Without one the panel shows `empty`. */
  coordinate?: CoordinateUsage;
  /** What the panel says when nothing is selected. */
  empty: { title: ReactNode; body: ReactNode };
};

/** The usage report for one schema coordinate, shown beside the SDL or a fields table. */
export function CoordinateUsagePanel({
  labels,
  coordinate,
  empty,
}: CoordinateUsagePanelProps): ReactElement {
  if (!coordinate) {
    return (
      <div className={styles.panel}>
        <MenuEmptyState icon="cube" title={empty.title}>
          {empty.body}
        </MenuEmptyState>
      </div>
    );
  }

  const { clientItems = [], operationItems = [], publishedBy, link } = coordinate;
  const metadata = publishedBy?.metadata ?? [];

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.overline}>{labels.selected}</span>
        <span className={styles.coordinate}>{coordinate.name}</span>
        <h3 className={styles.title}>{coordinate.title}</h3>
        {coordinate.body ? <p className={styles.body}>{coordinate.body}</p> : null}
      </div>
      <div className={styles.stats}>
        <Stat label={labels.requests} value={coordinate.requests} />
        <Stat label={labels.clients} value={coordinate.clients} />
        <Stat label={labels.operations} value={coordinate.operations} />
      </div>
      {clientItems.length > 0 ? (
        <div className={styles.clients}>
          <SectionHead label={labels.clients} />
          <Bars layout="inline" items={clientItems} />
        </div>
      ) : null}
      {operationItems.length > 0 ? (
        <div className={styles.operations}>
          <SectionHead label={labels.operations} />
          <OperationList items={operationItems} />
        </div>
      ) : null}
      {publishedBy ? (
        <div className={styles.publishedBy}>
          <SectionHead label={labels.publishedBy} />
          <div className={styles.owner}>
            <CodeLabel icon="package">{publishedBy.subgraph}</CodeLabel>
            {publishedBy.note ? <span className={styles.note}>{publishedBy.note}</span> : null}
          </div>
          {metadata.length > 0 ? (
            <ul className={styles.metadata}>
              {metadata.map(pair => (
                <li key={pair} className={styles.metadataItem}>
                  <CodeLabel>{pair}</CodeLabel>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      {link ? (
        <div className={styles.links}>
          <Link {...link} />
        </div>
      ) : null}
    </div>
  );
}
