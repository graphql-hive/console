import type { ReactElement, ReactNode } from 'react';
import { Link, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertMessageProps = {
  /** The color of the bar at the message's edge. */
  severity: 'info' | 'warning' | 'critical';
  /** The first line: "Checkout p95 over 5s is firing". */
  title: ReactNode;
  /** The lines under it, in order. No two are the same. */
  lines: readonly string[];
  /** The message's link back to Hive. */
  link: LinkProps;
};

/** The message a chat channel gets when an alert fires, as the alert form previews it. */
export function AlertMessage({ severity, title, lines, link }: AlertMessageProps): ReactElement {
  return (
    <div className={styles.message}>
      <span className={styles.severity[severity]} />
      <div className={styles.messageText}>
        <span className={styles.messageTitle}>{title}</span>
        {lines.map(line => (
          <span key={line}>{line}</span>
        ))}
        <Link kind="external" {...link} />
      </div>
    </div>
  );
}
