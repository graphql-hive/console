import type { ReactElement, ReactNode } from 'react';
import { Link, Stack, type LinkProps } from '@graphql-hive/honeycomb-primitives';
import { Block, type BlockProps } from '../block/block';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertChannel = {
  id: string;
  /** The channel's name: "#prod-alerts". */
  name: ReactNode;
  /** What it is, and what is wrong with it if anything: "Webhook, failing since 16 Nov". */
  kind: ReactNode;
};

export type AlertSendsToProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  state?: 'default' | 'loading';
  channels: readonly AlertChannel[];
  /** To the notification channels, under the list. */
  link: LinkProps;
  labels: {
    /** The block's name: "Sends to". */
    title: string;
    /** In the list's place when the alert sends to no channel. */
    none: string;
  };
};

function AlertChannelItem({ name, kind }: AlertChannel): ReactElement {
  return (
    <div className={styles.channel}>
      <span className={styles.channelName}>{name}</span>
      <span className={styles.channelKind}>{kind}</span>
    </div>
  );
}

/** Figma's Block / Sends to on an alert's page: the channels that hear when the alert fires. */
export function AlertSendsTo({
  state = 'default',
  channels,
  link,
  labels,
  variant = 'tray',
  ...style
}: AlertSendsToProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title} loading={state === 'loading'}>
      <Stack gap={2.5} align="start">
        {channels.length === 0 ? (
          <div className={styles.channel}>
            <span className={styles.channelName}>{labels.none}</span>
          </div>
        ) : (
          channels.map(channel => <AlertChannelItem key={channel.id} {...channel} />)
        )}
        <Link kind="internal" {...link} />
      </Stack>
    </Block>
  );
}

export type AlertLinksProps = Pick<BlockProps, 'variant' | 'onVariantChange' | 'styleLabels'> & {
  /** Where to read more about what the alert watches. */
  links: readonly (LinkProps & { id: string })[];
  labels: {
    /** The block's name: "More from Checkout". */
    title: string;
  };
};

/** Figma's Block / Links on an alert's page: the same numbers in Insights and in Traces. */
export function AlertLinks({
  links,
  labels,
  variant = 'tray',
  ...style
}: AlertLinksProps): ReactElement {
  return (
    <Block {...style} variant={variant} label={labels.title}>
      <Stack gap={2.5} align="start">
        {links.map(({ id, ...link }) => (
          <Link key={id} kind="internal" {...link} />
        ))}
      </Stack>
    </Block>
  );
}
