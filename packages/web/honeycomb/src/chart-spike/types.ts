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

// Figma's Chart axes: a 48px gutter for the y labels and 27px under the plot for the x labels.
export const gutter = 48;
export const plotHeight = 225;
export const chartHeight = 252;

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

export const yTicks = (yMax: number, yStep: number): number[] =>
  Array.from({ length: Math.round(yMax / yStep) + 1 }, (_, index) => index * yStep);

/** Moves the active point with the keyboard. Returns undefined for a key that isn't handled. */
export const nextIndex = (key: string, active: number | undefined, count: number, page: number) => {
  const from = active ?? -1;
  switch (key) {
    case 'ArrowRight':
      return Math.min(count - 1, from + 1);
    case 'ArrowLeft':
      return Math.max(0, (active ?? count) - 1);
    case 'PageDown':
      return Math.min(count - 1, from + page);
    case 'PageUp':
      return Math.max(0, (active ?? count) - page);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return undefined;
  }
};
