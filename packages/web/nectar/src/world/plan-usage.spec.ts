import { parse } from 'graphql';
import { createNectar } from '../nectar';
import { demoWorld } from './index';
import { people } from './people';
import { admin } from './roles';
import { monthOf, pausedAt, retentionBoundary } from './traffic';
import type { Organization } from './types';

const hour = 3_600_000;
const day = 24 * hour;

const [storefront] = demoWorld.organizations.find(one => one.slug === 'acme')!.projects;

// A Hobby organization that sends its million operations in about six days.
const busy: Organization = {
  slug: 'busy',
  plan: 'HOBBY',
  roles: [admin],
  members: [{ person: 'sam', role: 'Admin', owner: true }],
  projects: [{ ...storefront!, traffic: { weekly: 1_200_000 } }],
};
const world = { people, viewer: { person: 'sam' }, organizations: [busy] };
const target = {
  bySelector: { organizationSlug: 'busy', projectSlug: 'storefront-api', targetSlug: 'production' },
};

const Usage = parse(/* GraphQL */ `
  query Usage($target: TargetReferenceInput!, $period: DateRangeInput!, $month: Int!, $year: Int!) {
    organization(reference: { bySelector: { organizationSlug: "busy" } }) {
      isMonthlyOperationsLimitExceeded
      monthlyOperationsLimit
      usageEstimation(input: { month: $month, year: $year }) {
        operations
      }
    }
    target(reference: $target) {
      requestsOverTime(period: $period, resolution: 48) {
        value
      }
    }
  }
`);

// The first of a month just after midnight, a month's last evening, and a Monday just after midnight.
const moments = ['2026-12-01T00:05:00Z', '2026-11-30T21:40:00Z', '2026-12-14T00:30:00Z'];

test.each(moments)('at %s the limit pauses ingestion until the month ends', moment => {
  const now = new Date(moment);
  const nectar = createNectar({ now, world });
  // Whole hours, so each of the chart's points is one hour of the model.
  const to = Math.floor(now.getTime() / hour) * hour;
  const from = to - 2 * day;
  const { data, errors } = nectar.query(
    Usage as never,
    {
      target,
      period: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
      month: now.getUTCMonth() + 1,
      year: now.getUTCFullYear(),
    } as never,
  ) as any;
  const month = monthOf(busy, now, now.getUTCFullYear(), now.getUTCMonth());
  const over = month.pausedAt != null;

  expect(errors).toBeUndefined();
  expect(over).toBe(now.getUTCDate() > 7);
  expect(data.organization.isMonthlyOperationsLimitExceeded).toBe(over);
  expect(data.organization.usageEstimation.operations).toBe(month.total);
  expect(month.total >= 1_000_000).toBe(over);
  expect(month.total).toBeLessThan(1_020_000);
  // Each of the 48 hours has requests exactly when ingestion was running.
  data.target.requestsOverTime.forEach((point: { value: number }, index: number) => {
    expect(point.value > 0).toBe(!pausedAt(busy, now, from + index * hour));
  });
});

test.each(moments)('at %s a read may start on the day one past the retention', moment => {
  const now = new Date(moment);
  const nectar = createNectar({ now, world });
  const boundary = retentionBoundary(now, 'HOBBY');
  const read = (from: number) =>
    nectar.query(
      Usage as never,
      {
        target,
        period: { from: new Date(from).toISOString(), to: now.toISOString() },
        month: 1,
        year: 2026,
      } as never,
    ) as any;

  expect(new Date(boundary).toISOString()).toBe(
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 8)).toISOString(),
  );
  expect(read(boundary).errors).toBeUndefined();
  expect(read(boundary - 1).errors[0].extensions).toEqual({
    code: 'PERIOD_OUTSIDE_RETENTION',
    retentionInDays: 7,
  });
});
