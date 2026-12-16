import { hash } from './ids';
import type { Traffic } from './types';

const hour = 3_600_000;
const day = 24 * hour;
const week = 7 * day;

/** Change a week, for a trend that is going up. */
const slope = 0.12;

// More in the working day than at night, more on weekdays than at the weekend. Both average 1.
const byHour = (at: number) =>
  1 + 0.45 * Math.sin(((new Date(at).getUTCHours() - 9) / 24) * 2 * Math.PI);
const byWeekday = (at: number) => ([0, 6].includes(new Date(at).getUTCDay()) ? 0.75 : 1.1);

/**
 * The requests in one hour. It depends on the hour itself and never on when it is asked, apart
 * from the trend, which is counted from the start of today so the last week comes to `weekly`.
 */
function inHour(key: string, traffic: Traffic, now: Date, start: number): number {
  const today = Math.floor(now.getTime() / day) * day;
  const tilt = traffic.trend === 'up' ? slope : traffic.trend === 'down' ? -slope : 0;
  const trend = Math.max(0.1, 1 + tilt * ((start - today) / week + 0.5));
  const noise = 0.85 + (hash(`${key}@${start}`) / 0xffffffff) * 0.3;
  return (traffic.weekly / 168) * trend * byHour(start) * byWeekday(start) * noise;
}

/** The requests between two moments. Nothing has happened after now. */
export function requestsBetween(
  key: string,
  traffic: Traffic | undefined,
  now: Date,
  from: number,
  to: number,
): number {
  const end = Math.min(to, now.getTime());
  if (!traffic || end <= from) {
    return 0;
  }
  let total = 0;
  for (let start = Math.floor(from / hour) * hour; start < end; start += hour) {
    const part = (Math.min(end, start + hour) - Math.max(from, start)) / hour;
    total += inHour(key, traffic, now, start) * part;
  }
  return Math.round(total);
}

/** The same span cut into equal steps, oldest first, as the API's charts ask for it. */
export function requestsOverTime(
  key: string,
  traffic: Traffic | undefined,
  now: Date,
  from: number,
  to: number,
  steps: number,
): Array<{ date: string; value: number }> {
  const length = (to - from) / Math.max(1, steps);
  return Array.from({ length: Math.max(0, steps) }, (_, index) => {
    const start = from + index * length;
    return {
      date: new Date(start).toISOString(),
      value: requestsBetween(key, traffic, now, start, start + length),
    };
  });
}
