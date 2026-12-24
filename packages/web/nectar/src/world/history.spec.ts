import { historyOf, type ChangeNode } from './history';
import { demoWorld } from './index';
import { createWorld } from './world';

const world = createWorld(demoWorld);

const targetAt = (project: string, target: string) => {
  const acme = world.organization({ slug: 'acme' })!;
  const found = world.projectsOf(acme).find(one => one.data.slug === project)!;
  return world.targetsOf(found).find(one => one.data.slug === target)!;
};

// "2 breaking (1 in use), 1 dangerous, 3 safe", leaving out what there is none of.
const summary = (changes: readonly ChangeNode[]) => {
  const count = (level: string) =>
    changes.filter(change => change.change.criticality.level === level).length;
  const used = changes.filter(change => change.usedBy.length > 0).length;
  return [
    count('BREAKING') && `${count('BREAKING')} breaking (${used} in use)`,
    count('DANGEROUS') && `${count('DANGEROUS')} dangerous`,
    count('NON_BREAKING') && `${count('NON_BREAKING')} safe`,
  ]
    .filter(Boolean)
    .join(', ');
};

test('every written publish and check applies to its schema', () => {
  for (const organization of world.organizations) {
    for (const project of world.projectsOf(organization)) {
      for (const target of world.targetsOf(project)) {
        const { versions, checks } = historyOf(target);
        for (const one of [...versions, ...checks]) {
          expect(one.changes).toBeDefined();
        }
      }
    }
  }
});

test("the storefront's production versions are what the publishes describe", () => {
  const { versions } = historyOf(targetAt('storefront-api', 'production'));
  expect(
    versions.map(version => [
      version.publish.commit,
      version.composed.sdl ? summary(version.changes) : `${version.composed.errors.length} errors`,
    ]),
  ).toEqual([
    ['d91b7c4', '3 safe'],
    ['71e0a5b', '1 dangerous'],
    ['b19c3fe', '3 errors'],
    ['5d07af2', '2 safe'],
    ['0fa3d17', '1 breaking (0 in use)'],
    ['c8815de', ''],
    ['5c77e01', '4 breaking (0 in use)'],
    ['40b2c6a', '5 safe'],
    ['9d3f7e1', '19 safe'],
    ['2e6a0bd', ''],
  ]);
});

test('a check fails on errors and on breaking changes in use that nobody approved', () => {
  const { checks } = historyOf(targetAt('storefront-api', 'production'));
  expect(
    checks.map(check => [
      check.check.commit,
      check.__typename === 'FailedSchemaCheck' ? 'failed' : 'passed',
      check.composed.sdl ? summary(check.changes) : 'does not compose',
    ]),
  ).toEqual([
    ['e7b40d2', 'failed', '2 breaking (1 in use), 3 safe'],
    ['3fa81c7', 'failed', 'does not compose'],
    ['4d0a91c', 'passed', '1 breaking (1 in use), 2 safe'],
    ['90fe12a', 'passed', '2 safe'],
    ['77c0b3d', 'passed', ''],
    ['c52d8e0', 'failed', '1 safe'],
    ['1ab7f44', 'passed', '1 dangerous'],
    ['3e88c5b', 'passed', '1 safe'],
  ]);
});

test('a publish that does not compose leaves the version before it as the last valid one', () => {
  const { versions } = historyOf(targetAt('storefront-api', 'development'));
  expect(versions.map(version => version.composed.sdl != null)).toEqual([false, true]);
});
