import type {
  MetricAlertProps,
  MetricAlertSegment,
} from '../components/blocks/metric-alert/metric-alert';

/** Seven days of one alert: normal, a short firing, normal again, then firing until now. */
export const alertSegments: MetricAlertSegment[] = [
  { tone: 'success', share: 60 },
  { tone: 'danger', share: 8 },
  { tone: 'success', share: 194 },
  { tone: 'danger', share: 31 },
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
    status: { tone: 'warning', label: 'Pending · over the threshold for 2 min' },
  },
  recovering: {
    ...shared,
    status: { tone: 'info', label: 'Recovering · under the threshold for 3 min' },
  },
  normal: { ...shared, status: { tone: 'success', label: 'Normal · last fired 2 days ago' } },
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
      (_, index): MetricAlertSegment => ({
        tone: index % 2 === 0 ? 'success' : 'danger',
        share: index % 2 === 0 ? 40 : 3,
      }),
    ),
    { tone: 'neutral', share: 30 },
    { tone: 'danger', share: 0.01 },
    { tone: 'warning', share: 12 },
  ],
  timelineLabel: 'Fired 13 times in the last 7 days',
  start: '7 days ago',
  end: 'now',
};
