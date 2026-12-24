import type { ReactElement } from 'react';
import { Stack } from '@graphql-hive/honeycomb-primitives';
import {
  AlertStateBar,
  type AlertState,
  type AlertStateBarProps,
} from '../../data/alert-state-bar/alert-state-bar';
import { DataBlock, type DataBlockLabels, type DataBlockOptions } from '../block/data-block';
import { alertStateBarStyles } from '../../data/alert-state-bar/alert-state-bar.css';
import { metricAlertsStyles as styles } from './metric-alerts.css';

export type AlertStateBlockProps = DataBlockOptions & {
  state?: 'populated' | 'loading' | 'error';
  /** The alert's states over the range, oldest first. */
  segments: AlertStateBarProps['segments'];
  /** The states the legend names, in order. A paused alert adds `paused`. */
  legend?: readonly AlertState[];
  labels: DataBlockLabels & {
    /** The block's name: "State". */
    title: string;
    /** Says what the bar shows, for assistive technology. */
    bar: string;
    states: Record<AlertState, string>;
  };
};

const drawn: readonly AlertState[] = ['normal', 'pending', 'firing', 'recovering'];

type LegendItemProps = { state: AlertState; label: string };

function AlertStateLegendItem({ state, label }: LegendItemProps): ReactElement {
  return (
    <li className={styles.legendItem}>
      <span className={`${styles.swatch} ${alertStateBarStyles.fill[state]}`} aria-hidden />
      {label}
    </li>
  );
}

/** Figma's Block / State on an alert's page: when the alert was in each state over the range. */
export function AlertStateBlock({
  state = 'populated',
  segments,
  legend = drawn,
  labels,
  variant = 'panel',
  ...frame
}: AlertStateBlockProps): ReactElement {
  return (
    <DataBlock {...frame} variant={variant} label={labels.title} state={state} labels={labels}>
      <Stack gap={3}>
        <AlertStateBar size="md" segments={segments} label={labels.bar} />
        <ul className={styles.legend}>
          {legend.map(name => (
            <AlertStateLegendItem key={name} state={name} label={labels.states[name]} />
          ))}
        </ul>
      </Stack>
    </DataBlock>
  );
}
