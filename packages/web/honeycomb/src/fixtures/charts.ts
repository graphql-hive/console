// The points Figma's Time series draws, as heights in its 225px plot, so a chart built from them
// can be laid over the Figma frame.
const requestHeights =
  '202 203.5 203.5 203.9 206.8 203.5 204.9 206.8 199.1 189.9 179.7 156.4 118.6 77.8 100.6 83.2 99.6 152.1 179.2 195.7 201 201 203.9 204.9 205.9 204.4 205.9 207.8 205.9 201.5 207.3 206.8 197.6 189.4 185.5 161.7 103.5 95.3 75.9 87.6 105 140.9 174.9 197.2 200 203.9 202 202 202.5 203 203.5 207.3 204.9 203.5 205.4 200.5 198.1 194.2 176.3 137.5 119.1 81.3 55 112.3 125.4 155 180.7 187.9 203.9 202.5 207.8 208.3 218 223.3 221.9 219.9 221.9 219 218 223.3 223.8 218.5 218 216.1 208.8 192.8 195.2 195.2 206.8 210.7 214.6 216.1 220.9 222.3 218.5 218 223.3 218 219.9 218.5 222.8 221.9 223.3 222.3 223.3 222.3 219.9 211.7 200 202.5 192.8 204.4 201 208.3 219 221.4 222.8 219 224.3 219 208.3 203 203 202.5 207.8 201.5 206.8 200.5 205.4 195.7 179.2 164.2 113.2 80.8 59.9 62.3 103.5 141.8 177.2 198.6 202.5 206.8 202.5 203 202 201.5 205.9 203.5 202.5 205.4 202 203.9 198.1 189.4 175.3 155.4 100.6 67.2 93.4 63.8 95.8 147.7 174.4 194.2 198.6 203.5 204.4 204.4';

const failureHeights =
  '225.1 225 225 225 225.1 225.1 225 225.1 225 224.8 224.6 224.8 223.8 223.4 224 224.3 224.3 224.3 224.8 225 225 225 225 225 225 225.1 225 225 225.1 225.1 225.1 225 224.9 225 225 224.8 223.9 224.4 224.4 223.4 224.7 224.1 224.9 225 225 225.1 225.1 225.1 224.9 225.1 225 225.1 225.1 225.1 225.1 224.9 224.9 225.1 224.6 224.7 224.1 223.9 223.2 224.1 224.5 224.6 224.7 224.8 225 215 225.1 225.1 225.2 225.2 225.1 225.1 225.2 225.1 225.1 225.2 225.2 225.2 225.2 225.2 225.1 224.8 224.8 225 225.1 225.1 225.1 225.1 225.1 225.2 225.1 225.1 225.2 225.1 225.2 225.1 225.2 225.2 225.2 225.2 225.2 225.2 225.2 225.1 225.1 225.1 224.8 225 225 225 225.2 225.2 225.2 225.2 225.2 225.1 225 225.1 225 225.1 225.1 225.1 225 225.1 225.1 225 225 224.6 223.9 224.1 223.3 223.5 224.6 224.5 224.8 225.1 225.1 225.1 225 225.1 225 225.1 225.1 225 225 225.1 225 225 224.9 225 224.6 224.5 223.7 224.2 223.9 223.2 224.4 224.6 224.8 225 225.1 225 225.1 225';

const toValues = (heights: string): number[] =>
  heights
    .split(' ')
    .map(height => Math.max(0, Math.round(((225 - Number(height)) / 225) * 60_000)));

const hour = 60 * 60 * 1000;

/** 11 Nov 00:00 UTC, the first hour Figma draws. */
export const chartStart = Date.UTC(2026, 10, 11);

/** Requests and failed requests per hour over 7 days, as Figma draws them. */
export const requestsHourly = {
  start: chartStart,
  step: hour,
  requests: toValues(requestHeights),
  failed: toValues(failureHeights),
};

// A small seeded generator, so every load draws the same numbers.
const seeded = (seed: number) => () => {
  seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
  return seed / 4_294_967_296;
};

/** The same week per minute: 10,080 points with noise, for seeing how a chart holds up. */
export const requestsPerMinute = (() => {
  const random = seeded(7);
  const hourly = requestsHourly.requests;
  const requests: number[] = [];
  const failed: number[] = [];
  for (let minute = 0; minute < 7 * 24 * 60; minute++) {
    const at = minute / 60;
    const from = hourly[Math.min(Math.floor(at), hourly.length - 1)]!;
    const to = hourly[Math.min(Math.floor(at) + 1, hourly.length - 1)]!;
    const value = (from + (to - from) * (at % 1)) / 60;
    const noisy = Math.max(0, Math.round(value * (0.7 + random() * 0.6)));
    requests.push(noisy);
    failed.push(Math.round(noisy * random() * 0.02));
  }
  return { start: chartStart, step: 60 * 1000, requests, failed };
})();

/** Other weeks with the same shape, for a page of several charts. */
export const requestsWeek = (seed: number) => {
  const random = seeded(seed);
  const scale = 0.5 + random();
  const requests = requestsHourly.requests.map(value =>
    Math.round(value * scale * (0.8 + random() * 0.4)),
  );
  return {
    start: chartStart,
    step: hour,
    requests,
    failed: requests.map(value => Math.round(value * random() * 0.03)),
  };
};

// Figma's Latency heatmap: column.row:shade for each drawn cell, 28 columns by 12 rows.
const heatCells =
  '1.3:0.054 1.4:0.198 1.5:0.331 1.6:0.383 1.7:0.427 1.8:0.266 1.9:0.147 1.10:0.066 2.2:0.049 2.3:0.202 2.4:0.475 2.5:0.73 2.6:0.754 2.7:0.787 2.8:0.566 2.9:0.423 2.10:0.19 3.2:0.064 3.3:0.268 3.4:0.534 3.5:0.789 3.6:0.839 3.7:0.782 3.8:0.731 3.9:0.426 3.10:0.242 3.11:0 4.2:0 4.3:0.156 4.4:0.41 4.5:0.521 4.6:0.693 4.7:0.568 4.8:0.496 4.9:0.28 4.10:0.143 4.11:0 5.3:0.08 5.4:0.218 5.5:0.322 5.6:0.397 5.7:0.417 5.8:0.312 5.9:0.13 5.10:0.046 6.2:0.051 6.3:0.231 6.4:0.516 6.5:0.67 6.6:0.759 6.7:0.702 6.8:0.597 6.9:0.352 6.10:0.207 7.2:0.069 7.3:0.281 7.4:0.572 7.5:0.834 7.6:0.913 7.7:0.814 7.8:0.716 7.9:0.46 7.10:0.236 8.2:0 8.3:0.167 8.4:0.349 8.5:0.564 8.6:0.704 8.7:0.583 8.8:0.449 8.9:0.323 8.10:0.144 9.3:0.076 9.4:0.242 9.5:0.327 9.6:0.455 9.7:0.423 9.8:0.33 9.9:0.167 9.10:0.058 10.2:0.05 10.3:0.248 10.4:0.461 10.5:0.725 10.6:0.88 10.7:0.773 10.8:0.676 10.9:0.372 10.10:0.207 11.2:0.062 11.3:0.302 11.4:0.581 11.5:0.853 11.6:0.95 11.7:0.935 11.8:0.703 11.9:0.507 11.10:0.296 12.2:0 12.3:0.195 12.4:0.418 12.5:0.617 12.6:0.69 12.7:0.68 12.8:0.549 12.9:0.296 12.10:0.143 12.11:0.041 12.12:0 13.3:0.037 13.4:0.138 13.5:0.252 13.6:0.328 13.7:0.288 13.8:0.173 13.9:0.09 13.10:0 14.3:0.08 14.4:0.231 14.5:0.367 14.6:0.489 14.7:0.483 14.8:0.348 14.9:0.17 14.10:0.085 14.11:0 15.3:0.119 15.4:0.258 15.5:0.448 15.6:0.518 15.7:0.5 15.8:0.416 15.9:0.203 15.10:0.108 16.3:0.066 16.4:0.182 16.5:0.325 16.6:0.419 16.7:0.399 16.8:0.282 16.9:0.15 16.10:0.047 16.11:0.032 17.3:0.04 17.4:0.132 17.5:0.228 17.6:0.304 17.7:0.264 17.8:0.206 17.9:0.09 17.10:0 18.3:0.089 18.4:0.251 18.5:0.408 18.6:0.484 18.7:0.484 18.8:0.368 18.9:0.215 18.10:0.064 19.3:0.125 19.4:0.265 19.5:0.44 19.6:0.488 19.7:0.516 19.8:0.403 19.9:0.233 19.10:0.083 20.3:0.062 20.4:0.171 20.5:0.363 20.6:0.434 20.7:0.406 20.8:0.307 20.9:0.158 20.10:0.056 21.3:0.069 21.4:0.19 21.5:0.376 21.6:0.457 21.7:0.399 21.8:0.274 21.9:0.175 21.10:0.046 22.2:0.051 22.3:0.229 22.4:0.493 22.5:0.689 22.6:0.811 22.7:0.795 22.8:0.626 22.9:0.366 22.10:0.173 23.2:0.05 23.3:0.249 23.4:0.58 23.5:0.832 23.6:0.924 23.7:0.807 23.8:0.652 23.9:0.461 23.10:0.258 24.2:0 24.3:0.142 24.4:0.355 24.5:0.564 24.6:0.675 24.7:0.59 24.8:0.451 24.9:0.327 24.10:0.152 25.3:0.066 25.4:0.192 25.5:0.374 25.6:0.445 25.7:0.402 25.8:0.302 25.9:0.162 25.10:0.055 26.2:0.038 26.3:0.25 26.4:0.444 26.5:0.691 26.6:0.833 26.7:0.7 26.8:0.634 26.9:0.412 26.10:0.209 27.2:0.07 27.3:0.282 27.4:0.597 27.5:0.834 27.6:0.868 27.7:0.889 27.8:0.721 27.9:0.405 27.10:0.243 27.11:0 28.2:0 28.3:0.146 28.4:0.344 28.5:0.562 28.6:0.625 28.7:0.652 28.8:0.462 28.9:0.326 28.10:0.146';

export type HeatCell = {
  /** Counted from 0 at the start. */
  column: number;
  /** Counted from 0 at the bottom. */
  row: number;
  /** How full the cell is, 0 to 1. */
  share: number;
};

/** Latency against time as Figma draws it: 28 time buckets by 12 latency buckets. */
export const latencyHeat = {
  columns: 28,
  rows: 12,
  cells: heatCells.split(' ').map((cell): HeatCell => {
    const [place, share] = cell.split(':');
    const [column, row] = place!.split('.');
    return { column: Number(column) - 1, row: Number(row) - 1, share: Number(share) };
  }),
};

/** A week of hourly columns by 20 latency buckets: 3,360 cells, for seeing how a heatmap holds up. */
export const latencyHeatHourly = (() => {
  const random = seeded(11);
  const columns = 168;
  const rows = 20;
  const cells: HeatCell[] = [];
  const peak = Math.max(...requestsHourly.requests);
  for (let column = 0; column < columns; column++) {
    const load = requestsHourly.requests[column]! / peak;
    const center = 6 + load * 5;
    for (let row = 0; row < rows; row++) {
      const share =
        Math.exp(-((row - center) ** 2) / 10) * (0.25 + load * 0.75) * (0.8 + random() * 0.2);
      if (share > 0.03) {
        cells.push({ column, row, share: Math.min(1, share) });
      }
    }
  }
  return { columns, rows, cells };
})();

const day = 24 * hour;
const dayFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const timeFormat = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** The wording a chart is given for its values and points. */
export const formatCompact = (value: number): string => compact.format(value);
export const formatMs = (value: number): string => `${Math.round(value)} ms`;
export const formatDay = (time: number): string => dayFormat.format(time);
export const formatTime = (time: number): string => timeFormat.format(time);

/** Ticks up the y axis, one every `step`. */
export const valueTicks = (yMax: number, step: number, format: (value: number) => string) =>
  Array.from({ length: Math.floor(yMax / step) + 1 }, (_, index) => ({
    at: (index * step) / yMax,
    label: format(index * step),
  }));

/** One tick per day, in the middle of the day. */
export const dayTicks = (start: number, days: number, every = 1) =>
  Array.from({ length: Math.ceil(days / every) }, (_, index) => ({
    at: (index * every + 0.5) / days,
    label: formatDay(start + index * every * day),
  }));

const hours = requestsHourly.requests.length;
const peak = Math.max(...requestsHourly.requests);

/** Requests per hour split by project: four projects and the rest, for a stack. */
export const requestsByProject = (() => {
  const random = seeded(19);
  const shares = [0.38, 0.24, 0.17, 0.12, 0.09];
  const names = ['storefront', 'checkout', 'inventory', 'partner-api', 'Other'];
  return names.map((label, at) => ({
    label,
    values: requestsHourly.requests.map(value =>
      Math.round(value * shares[at]! * (0.85 + random() * 0.3)),
    ),
  }));
})();

/** p95 latency per hour for four subgraphs, in ms. */
export const latencyBySubgraph = (() => {
  const random = seeded(23);
  const base = [120, 210, 90, 320];
  const names = ['products', 'inventory', 'reviews', 'shipping'];
  return names.map((label, at) => ({
    label,
    values: requestsHourly.requests.map(value =>
      Math.round(base[at]! * (0.75 + (value / peak) * 0.6 + random() * 0.15)),
    ),
  }));
})();

/** p95 and p99 latency per hour against a 400 ms alert, with the hours the alert fired. */
export const latencyAlert = (() => {
  const random = seeded(29);
  const p95 = requestsHourly.requests.map(value =>
    Math.round(160 + (value / peak) * 300 + random() * 30),
  );
  const p99 = p95.map(value => Math.round(value * (1.25 + random() * 0.15)));
  const fired: { from: number; to: number }[] = [];
  let from: number | undefined;
  for (let index = 0; index <= hours; index++) {
    const over = index < hours && p95[index]! > 400;
    if (over && from === undefined) {
      from = index;
    } else if (!over && from !== undefined) {
      fired.push({ from, to: index - 1 });
      from = undefined;
    }
  }
  return { threshold: 400, p95, p99, fired };
})();

/** The same latency for a target that only started reporting on day 3, with an hour missing later. */
export const latencySparse = latencyAlert.p95.map((value, index) =>
  index < 52 || (index >= 100 && index < 106) ? null : value,
);

/** Operations used through a 30 day month: used to today, projected after, and the plan's limit. */
export const usageMonth = (() => {
  const random = seeded(31);
  const days = 30;
  const today = 17;
  const limit = 100_000_000;
  const used: (number | null)[] = [];
  const projected: (number | null)[] = [];
  let total = 0;
  for (let index = 0; index < days; index++) {
    if (index <= today) {
      total += 3_600_000 + random() * 1_600_000;
      used.push(Math.round(total));
      projected.push(index === today ? Math.round(total) : null);
    } else {
      const reached = total >= limit;
      total += 4_400_000;
      used.push(null);
      projected.push(reached ? null : Math.min(limit, Math.round(total)));
    }
  }
  const reaches = projected.indexOf(limit);
  return {
    start: Date.UTC(2026, 10, 1),
    days,
    today,
    limit,
    used,
    projected,
    usedToday: used[today]!,
    reaches,
  };
})();

/** Requests per hour through one day, for bars. */
export const requestsDay = {
  start: chartStart + 2 * day,
  step: hour,
  requests: requestsHourly.requests.slice(48, 72),
};

/** How many requests took how long: 28 buckets of 25 ms. */
export const latencyBuckets = (() => {
  const random = seeded(37);
  const step = 25;
  const counts = Array.from({ length: 28 }, (_, index) => {
    const main = Math.exp(-((index - 6) ** 2) / 14);
    const tail = 0.18 * Math.exp(-((index - 19) ** 2) / 10);
    return Math.round((main + tail) * 42_000 * (0.9 + random() * 0.2));
  });
  return { step, counts };
})();
