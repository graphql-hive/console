import { addressAt, addressOf } from '../fixtures/address';
import { routeOf } from './router-paths';

const to = (href: string) => {
  const address = addressAt(href);
  return address && routeOf(address);
};

test('an address survives being written and read', () => {
  const address = {
    organization: 'acme',
    project: 'inventory',
    target: 'production',
    location: { section: 'Metric Alerts', page: 'History' },
    entity: 'rule 1',
  };
  expect(addressAt(addressOf(address))).toEqual(address);
  expect(addressAt('#whats-new')).toBeUndefined();
  expect(addressAt('https://example.com/docs')).toBeUndefined();
});

test('an organization address goes to its page, and its first page by default', () => {
  expect(to('#/acme')).toBe('/dashboard');
  expect(to('#/acme?section=Membership&page=Members')).toBe('/membership/members');
  expect(to('#/acme?section=Activity')).toBe('/activity/activity');
  expect(to('#/acme?section=Notifications&page=Channels&id=c1')).toBe('/notifications/channels/c1');
});

test('a project and a target address go to their own place', () => {
  expect(to('#/acme/inventory')).toBe('/projects/inventory/overview');
  expect(to('#/acme/inventory?section=Policy')).toBe('/projects/inventory/policy');
  expect(to('#/acme/inventory/staging')).toBe('/projects/inventory/targets/staging/overview');
  expect(to('#/acme/inventory/production?section=Schema&page=History')).toBe(
    '/projects/inventory/targets/production/history',
  );
});

test('an entity opens its own page', () => {
  const place = '#/acme/inventory/production';
  expect(to(`${place}?section=Checks&page=Checks&id=check-9`)).toBe(
    '/projects/inventory/targets/production/checks/check-9',
  );
  expect(to(`${place}?section=Metric+Alerts&page=Rules&id=rule-2`)).toBe(
    '/projects/inventory/targets/production/alerts/rule-2',
  );
  // What the activity feed names: a version, a proposal, and the rule behind an alert.
  expect(to(`${place}?section=Schema&page=History&id=version-3`)).toBe(
    '/projects/inventory/targets/production/history/version-3',
  );
  expect(to(`${place}?section=Schema&page=Proposals&id=proposal-7`)).toBe(
    '/projects/inventory/targets/production/proposals/proposal-7',
  );
  expect(to(`${place}?section=Metric+Alerts&page=History&id=rule-2`)).toBe(
    '/projects/inventory/targets/production/alerts/rule-2',
  );
  expect(to(`${place}?section=Traces&id=abc`)).toBe(
    '/projects/inventory/targets/production/traces/abc',
  );
});

test('an address the preview has no page for goes nowhere', () => {
  expect(to('#/acme?section=Billing')).toBeUndefined();
  expect(to('#/acme/inventory/production?section=Deployments')).toBeUndefined();
});
