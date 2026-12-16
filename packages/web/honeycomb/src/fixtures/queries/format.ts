const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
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
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}

/** The seven days up to a moment, as the API takes a period. */
export const lastWeek = (now: Date) => ({
  from: new Date(now.getTime() - 7 * 24 * 3_600_000).toISOString(),
  to: now.toISOString(),
});
