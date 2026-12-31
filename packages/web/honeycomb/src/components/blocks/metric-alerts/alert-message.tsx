import type { ReactElement, ReactNode } from 'react';
import { Link, Row, Stack, Tag, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Avatar } from '../../patterns/avatar/avatar';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertMessageLabels = {
  /** Who the message is from: "GraphQL Hive". */
  sender: string;
  /** The tag beside the sender in Slack and Discord: "APP". */
  app: string;
  /** When it was sent: "2:14 PM". */
  time: string;
  /** Slack's line over the attachment: 'Metric alert triggered: "Checkout p95 over 5s"'. */
  summary: string;
  /** What happened to the alert: "triggered". */
  action: string;
  /** Between the alert's name and what happened to it. */
  separator: string;
  /** What Discord puts before the title. */
  marker: string;
  type: string;
  severity: string;
  target: string;
  /** Between the target and its project: "in". */
  in: string;
};

export type AlertMessageProps = {
  /** The app the message is read in. Each has its own layout. */
  kind: 'slack' | 'teams' | 'discord';
  /** The color of the bar at the message's edge. */
  severity: 'info' | 'warning' | 'critical';
  /** The alert's name. */
  name: string;
  /** The alert's type, as the message spells it: "LATENCY". */
  type: string;
  /** The alert's severity, as the message spells it: "WARNING". */
  level: string;
  /** The reading that set it off. `value` is set strong. */
  change: { before: string; value: string; after: string };
  /** The target's slug. */
  targetSlug: string;
  /** The project's slug. */
  projectSlug: string;
  /** The message's link back to Hive. */
  link: LinkProps;
  labels: AlertMessageLabels;
};

type PartProps = Omit<AlertMessageProps, 'kind'>;

function Change({ change }: Pick<PartProps, 'change'>): ReactElement {
  return (
    <span>
      {change.before}
      <strong className={styles.messageStrong}>{change.value}</strong>
      {change.after}
    </span>
  );
}

function SlackBody(props: PartProps): ReactElement {
  const { labels } = props;
  return (
    <>
      <span>{labels.summary}</span>
      <Row gap={3} align="stretch">
        <span className={styles.severity[props.severity]} />
        <Stack gap={1} align="start">
          <span>
            <strong className={styles.messageStrong}>{props.name}</strong> {labels.separator}{' '}
            {labels.action}
          </span>
          <span>
            {labels.type}: {props.type} | {labels.severity}: {props.level}
          </span>
          <Change change={props.change} />
          <span>
            {labels.target}: <code className={styles.messageCode}>{props.targetSlug}</code>{' '}
            {labels.in} <code className={styles.messageCode}>{props.projectSlug}</code>
          </span>
          <Link kind="external" {...props.link} />
        </Stack>
      </Row>
    </>
  );
}

function TeamsFact({ label, value }: { label: string; value: ReactNode }): ReactElement {
  return (
    <Row gap={3} align="stretch">
      <dt className={styles.teamsFactLabel}>{label}</dt>
      <dd className={styles.messageValue}>{value}</dd>
    </Row>
  );
}

function TeamsBody(props: PartProps): ReactElement {
  const { labels } = props;
  const facts = [
    [labels.type, props.type],
    [labels.severity, props.level],
    [labels.target, `${props.targetSlug} ${labels.in} ${props.projectSlug}`],
  ] as const;
  return (
    <div className={styles.teamsCard}>
      <span className={styles.teamsBar[props.severity]} />
      <div className={styles.teamsContent}>
        <strong className={styles.messageStrong}>
          {props.name} {labels.separator} {labels.action}
        </strong>
        <Change change={props.change} />
        <Link kind="external" {...props.link} />
        <dl className={styles.teamsFacts}>
          {facts.map(([label, value]) => (
            <TeamsFact key={label} label={label} value={value} />
          ))}
        </dl>
      </div>
    </div>
  );
}

function DiscordField({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <Stack gap={0.5}>
      <dt className={styles.messageStrong}>{label}</dt>
      <dd className={styles.discordValue}>{value}</dd>
    </Stack>
  );
}

function DiscordBody(props: PartProps): ReactElement {
  const { labels } = props;
  return (
    <div className={styles.discordEmbed}>
      <span className={styles.discordBar[props.severity]} />
      <div className={styles.discordContent}>
        <strong className={styles.discordTitle}>
          {labels.marker} {props.name} {labels.separator} {labels.action}
        </strong>
        <Change change={props.change} />
        <Link kind="external" {...props.link} />
        <Stack gap={2} render={<dl />}>
          <Row gap={8} align="stretch">
            <DiscordField label={labels.type} value={props.type} />
            <DiscordField label={labels.severity} value={props.level} />
          </Row>
          <DiscordField
            label={labels.target}
            value={`${props.targetSlug} ${labels.in} ${props.projectSlug}`}
          />
        </Stack>
      </div>
    </div>
  );
}

/** The line under a message preview that says what it leaves out. */
export function AlertMessageNote({ children }: { children: string }): ReactElement {
  return <p className={styles.messageNote}>{children}</p>;
}

/**
 * The message a chat channel gets when an alert fires, as the alert form previews it: the
 * senders' own wording, in the layout of the app it is read in.
 */
export function AlertMessage({ kind, ...props }: AlertMessageProps): ReactElement {
  const { labels } = props;
  return (
    <div className={styles.chat}>
      <Avatar name={labels.sender} shape={kind === 'slack' ? 'square' : 'circle'} />
      <div className={styles.chatBody}>
        <Row gap={2}>
          <strong className={styles.messageStrong}>{labels.sender}</strong>
          {kind === 'teams' ? null : <Tag>{labels.app}</Tag>}
          <span className={styles.chatTime}>{labels.time}</span>
        </Row>
        {kind === 'slack' ? (
          <SlackBody {...props} />
        ) : kind === 'teams' ? (
          <TeamsBody {...props} />
        ) : (
          <DiscordBody {...props} />
        )}
      </div>
    </div>
  );
}
