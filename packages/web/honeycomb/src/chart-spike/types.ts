import type { HeatCell } from '../fixtures/charts';

export type SpikeLine = {
  label: string;
  tone: 'accent' | 'danger';
  /** Fills under the line. */
  area?: boolean;
  values: readonly number[];
};

export type TimeSeriesSpikeProps = {
  /** Names the chart for assistive technology. */
  label: string;
  /** When the first point is, in ms. */
  start: number;
  /** The time between points, in ms. */
  step: number;
  lines: readonly SpikeLine[];
  yMax: number;
  yStep: number;
  /** A calendar span marked on the plot, in points from the start. */
  band?: { from: number; to: number; label: string };
  /** One point called out. */
  note?: { at: number; title: string; detail: string };
  /** Called once the chart has drawn. */
  onReady?: () => void;
};

export type HeatmapSpikeProps = {
  label: string;
  columns: number;
  rows: number;
  cells: readonly HeatCell[];
  onReady?: () => void;
};

// Figma's Time series plot is 225px tall.
export const plotHeight = 225;

const day = 24 * 60 * 60 * 1000;

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

export const formatValue = (value: number): string => compact.format(value);
export const formatTime = (time: number): string => timeFormat.format(time);

/** One label per day, at the middle of the day, as a share of the plot's width. */
export const dayLabels = (start: number, step: number, count: number) => {
  const days = Math.round((count * step) / day);
  return Array.from({ length: days }, (_, index) => ({
    at: (index + 0.5) / days,
    label: dayFormat.format(start + index * day),
  }));
};
