import type { Duration } from './types';

const minute = 60_000;

/** A duration in milliseconds. */
export const length = (duration: Duration) =>
  ((duration.weeks ?? 0) * 7 * 24 * 60 +
    (duration.days ?? 0) * 24 * 60 +
    (duration.hours ?? 0) * 60 +
    (duration.minutes ?? 0)) *
  minute;

/** The session's now: the given moment without its seconds, so two reads in a session agree. */
export const startOfMinute = (moment: Date) =>
  new Date(Math.floor(moment.getTime() / minute) * minute);

/** The moment a duration before now, as the API writes a DateTime. */
export const ago = (now: Date, duration: Duration) =>
  new Date(now.getTime() - length(duration)).toISOString();

/** The moment a duration after now. */
export const ahead = (now: Date, duration: Duration) =>
  new Date(now.getTime() + length(duration)).toISOString();
