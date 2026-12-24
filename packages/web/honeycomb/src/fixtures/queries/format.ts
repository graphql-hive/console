import { timeWords } from '../labels';

const units: Array<[Parameters<typeof timeWords.ago>[1], number]> = [
  ['year', 365 * 24 * 3_600_000],
  ['month', 30 * 24 * 3_600_000],
  ['day', 24 * 3_600_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];

/** "1 hour ago", "4 days ago": how long before now a moment was. */
export function timeAgo(date: string, now: Date): string {
  const passed = now.getTime() - new Date(date).getTime();
  const [unit, length] = units.find(([, size]) => passed >= size) ?? ['minute', 60_000];
  const count = Math.max(1, Math.floor(passed / length));
  return timeWords.ago(count, unit);
}

/** The seven days up to a moment, as the API takes a period. */
export const lastWeek = (now: Date) => ({
  from: new Date(now.getTime() - 7 * 24 * 3_600_000).toISOString(),
  to: now.toISOString(),
});

const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayLength = 24 * 3_600_000;
const dayOf = (moment: number) => Math.floor(moment / dayLength);

/** "14:10": the time of a moment, in UTC as every date in the previews is. */
export const timeOf = (moment: string) => clock.format(new Date(moment));

/** "23 Nov": the day of a moment. */
export const dateOf = (moment: string) => date.format(new Date(moment));

const longDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "16 Dec 2026": the day of a moment, with its year. */
export const longDateOf = (moment: string) => longDate.format(new Date(moment));

/** "Today", "Yesterday" or the date: the day a moment was on, seen from now. */
export function dayLabel(moment: string, now: Date): string {
  const days = dayOf(now.getTime()) - dayOf(new Date(moment).getTime());
  return days <= 0 ? timeWords.today : days === 1 ? timeWords.yesterday : dateOf(moment);
}

/** The time for a moment today, the date and time for one before. */
export const momentOf = (moment: string, now: Date) =>
  dayLabel(moment, now) === timeWords.today
    ? timeOf(moment)
    : `${dateOf(moment)}, ${timeOf(moment)}`;

/** The seven days before the last seven, to compare a week with. */
export const weekBefore = (now: Date) => ({
  from: new Date(now.getTime() - 14 * dayLength).toISOString(),
  to: new Date(now.getTime() - 7 * dayLength).toISOString(),
});
