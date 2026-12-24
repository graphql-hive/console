import { demoWorld } from './index';
import { overTime, trafficOf, type Atom } from './traffic';
import { createWorld } from './world';

const hour = 3_600_000;
const day = 24 * hour;
const now = new Date('2026-12-16T15:20:00Z');

const world = createWorld(demoWorld);
const acme = world.organization({ slug: 'acme' })!;
const storefront = world.projectsOf(acme).find(one => one.data.slug === 'storefront-api')!;
const production = world.targetsOf(storefront).find(one => one.data.slug === 'production')!;

const all = () => true;
const sum = (values: readonly number[]) => values.reduce((total, one) => total + one, 0);

test('the operations, the clients and the chart each add up to the total', () => {
  const traffic = trafficOf(production, now);
  const [from, to] = [now.getTime() - 7 * day, now.getTime()];
  const total = traffic.requests(all, from, to);
  const by = (key: (atom: Atom) => string) =>
    sum(
      [...new Set(traffic.atoms.map(key))].map(value =>
        traffic.requests(atom => key(atom) === value, from, to),
      ),
    );

  expect(total).toBeGreaterThan(900_000);
  expect(by(atom => atom.operation.name)).toBe(total);
  expect(by(atom => `${atom.client}@${atom.version}`)).toBe(total);
  // 50 steps do not fall on whole hours, which is where a sum of rounded parts would drift.
  expect(
    sum(
      overTime(from, to, 50, (start, end) => traffic.requests(all, start, end)).map(p => p.value),
    ),
  ).toBe(total);
});

test('an hour that has passed reads the same an hour later', () => {
  const later = new Date(now.getTime() + hour);
  const yesterday = now.getTime() - day;
  const hours = (at: Date) =>
    overTime(yesterday - day, yesterday, 24, (start, end) =>
      trafficOf(production, at).requests(all, start, end),
    ).map(point => point.value);

  expect(hours(later)).toEqual(hours(now));
});

test('an incident shows as more failures and slower answers, and only while it lasts', () => {
  const traffic = trafficOf(production, now);
  const start = Math.floor(now.getTime() / day) * day - 2 * day + 13 * hour;
  const during = [start, start + 3 * hour] as const;
  const before = [start - 3 * hour, start] as const;

  expect(traffic.failures(all, ...during)).toBeGreaterThan(5 * traffic.failures(all, ...before));
  expect(traffic.durations(all, ...during).p95).toBeGreaterThan(
    1.5 * traffic.durations(all, ...before).p95,
  );
});
