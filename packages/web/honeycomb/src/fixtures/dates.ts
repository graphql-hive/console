import type {
  DateRangeOption,
  DateRangeText,
} from '../components/filters/date-range-menu/date-range-menu';
import { nectar } from './nectar';

const day = 24 * 60 * 60 * 1000;

/** The day the previews treat as today: nectar's, which is the real one unless `?now=` fixes it. */
export const today = new Date(
  nectar.now.getFullYear(),
  nectar.now.getMonth(),
  nectar.now.getDate(),
);

/** How far back the plan in the previews keeps data. */
export const retentionDays = 90;

export const oldestDay = new Date(today.getTime() - retentionDays * day);

const units: Record<string, { name: string; days: number }> = {
  m: { name: 'minute', days: 1 / 1440 },
  h: { name: 'hour', days: 1 / 24 },
  d: { name: 'day', days: 1 },
  w: { name: 'week', days: 7 },
  M: { name: 'month', days: 30 },
  y: { name: 'year', days: 365 },
};

/** Reads "now", "now-7d" or "2026-11-10" as a moment. A stand-in for the app's date math. */
export const toMoment = (text: string, now = today): Date | undefined => {
  const typed = text.trim();
  if (typed === 'now') {
    return now;
  }
  const math = /^now-(\d+)([mhdwMy])$/.exec(typed);
  if (math) {
    return new Date(now.getTime() - Number(math[1]) * units[math[2]!]!.days * day);
  }
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typed);
  if (date) {
    const made = new Date(Number(date[1]), Number(date[2]) - 1, Number(date[3]));
    return Number.isNaN(made.getTime()) ? undefined : made;
  }
  return undefined;
};

export const toDay = (text: string, now = today): Date | undefined => {
  const moment = toMoment(text, now);
  return moment && new Date(moment.getFullYear(), moment.getMonth(), moment.getDate());
};

const two = (value: number) => String(value).padStart(2, '0');

export const toDateText = (date: Date): string =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

const last = (count: number, unit: string, kept = retentionDays): DateRangeOption => {
  const { name, days } = units[unit]!;
  return {
    label: `Last ${count} ${name}${count === 1 ? '' : 's'}`,
    from: `now-${count}${unit}`,
    to: 'now',
    disabled: count * days > kept,
  };
};

/** The ready-made ranges Figma draws. */
export const rangeOptions: DateRangeOption[] = [
  last(24, 'h'),
  last(7, 'd'),
  last(14, 'd'),
  last(30, 'd'),
  last(90, 'd'),
  last(6, 'M'),
  last(1, 'y'),
];

/** The ranges for what is typed: a number offers every unit, anything else narrows the list. */
export const rangesFor = (query: string, kept = retentionDays): DateRangeOption[] => {
  const typed = query.trim();
  if (/^\d+$/.test(typed) && Number(typed) > 0) {
    return Object.keys(units).map(unit => last(Number(typed), unit, kept));
  }
  return rangeOptions
    .filter(option => option.label.toLowerCase().includes(typed.toLowerCase()))
    .map(option => last(Number(/\d+/.exec(option.from)![0]), option.from.slice(-1), kept));
};

/** What is wrong with a typed range, in words. */
export const rangeErrors = (range: DateRangeText, oldest = oldestDay, now = today) => {
  const from = toMoment(range.from, now);
  const to = toMoment(range.to, now);
  return {
    from: !from
      ? 'Use a date such as 2026-11-10, or now-7d.'
      : from < oldest
        ? 'Older than your plan keeps.'
        : undefined,
    to: !to
      ? 'Use a date such as 2026-11-16, or now.'
      : from && to <= from
        ? 'Must be after From.'
        : undefined,
  };
};

/** A range in words for its chip: a ready-made range's label, or the two ends. */
export const rangeLabel = (range: DateRangeText): string =>
  rangeOptions.find(option => option.from === range.from && option.to === range.to)?.label ??
  (/^now-(\d+)([mhdwMy])$/.test(range.from) && range.to === 'now'
    ? last(Number(/\d+/.exec(range.from)![0]), range.from.slice(-1)).label
    : `${range.from} to ${range.to}`);

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A day as the Audit log export writes it: "1 Nov 2026". */
export const toShortDateText = (date: Date): string =>
  `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;

export const fromShortDateText = (text: string): Date | undefined => {
  const typed = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(text.trim());
  const month = typed
    ? months.findIndex(name => name.toLowerCase() === typed[2]!.toLowerCase())
    : -1;
  return typed && month !== -1 ? new Date(Number(typed[3]), month, Number(typed[1])) : undefined;
};
