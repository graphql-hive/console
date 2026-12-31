import type { MetricAlertProps } from '../components/blocks/metric-alert/metric-alert';
import type { AlertStateSegment } from '../components/data/alert-state-bar/alert-state-bar';

// Seven days of one alert: normal, a short firing, normal again, then what it is doing now.
const week: AlertStateSegment[] = [
  { state: 'normal', share: 60 },
  { state: 'pending', share: 3 },
  { state: 'firing', share: 8 },
  { state: 'recovering', share: 3 },
  { state: 'normal', share: 188 },
];

export const alertSegments: AlertStateSegment[] = [
  ...week,
  { state: 'pending', share: 4 },
  { state: 'firing', share: 27 },
];

const shared = {
  segments: alertSegments,
  timelineLabel: 'Fired twice in the last 7 days',
  start: '7 days ago',
  end: 'now',
};

/** The alert in each of its states, as Figma draws them. */
export const alertStates: Record<string, MetricAlertProps> = {
  firing: { ...shared, status: { tone: 'danger', label: 'Firing for 14 min' } },
  pending: {
    ...shared,
    segments: [...week, { state: 'pending', share: 12 }],
    status: { tone: 'warning', label: 'Pending · over the threshold for 2 min' },
  },
  recovering: {
    ...shared,
    segments: [
      ...week,
      { state: 'pending', share: 4 },
      { state: 'firing', share: 20 },
      { state: 'recovering', share: 8 },
    ],
    status: { tone: 'info', label: 'Recovering · under the threshold for 3 min' },
  },
  normal: {
    ...shared,
    segments: [...week, { state: 'normal', share: 31 }],
    status: { tone: 'success', label: 'Normal · last fired 2 days ago' },
  },
};

/** An alert that flapped all week, with one stretch too short to see at its share. */
export const alertFlapping: MetricAlertProps = {
  status: {
    tone: 'warning',
    label: 'Pending · over the threshold for 2 min on a rule with a very long condition',
  },
  segments: [
    ...Array.from(
      { length: 24 },
      (_, index): AlertStateSegment => ({
        state: index % 2 === 0 ? 'normal' : 'firing',
        share: index % 2 === 0 ? 40 : 3,
      }),
    ),
    { state: 'paused', share: 30 },
    { state: 'firing', share: 0.01 },
    { state: 'pending', share: 12 },
  ],
  timelineLabel: 'Fired 13 times in the last 7 days',
  start: '7 days ago',
  end: 'now',
};
