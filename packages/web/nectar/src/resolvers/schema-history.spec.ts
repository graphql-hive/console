import { parse } from 'graphql';
import { createNectar } from '../nectar';

const at = { organizationSlug: 'acme', projectSlug: 'storefront-api', targetSlug: 'production' };

const ask = (document: string, variables = {}) => {
  const answer = createNectar().request(parse(document) as never, variables as never);
  return answer.then(({ data, errors }) => {
    expect(errors).toBeUndefined();
    return data as any;
  });
};

const version = `
  id
  schemaChanges { edges { node { message } } }
  origin {
    __typename
    ... on SchemaVersionPublishOrigin { publishedSubgraphs { name } }
    ... on SchemaVersionSubgraphRemoveOrigin { removedSubgraphs { name } }
  }
  subgraphDiffs {
    __typename
    ... on SubgraphDiffAdded { subgraphVersion { serviceName } }
    ... on SubgraphDiffUnchanged { subgraphVersion { serviceName revision } }
    ... on SubgraphDiffRemoved { removedSubgraphVersion { serviceName sdl } }
    ... on SubgraphDiffChanged {
      subgraphVersion { serviceName sdl url revision }
      previousSubgraphVersion { serviceName sdl revision }
      changes { edges { node { message } } }
    }
  }
`;

test('a version says what it did to each service, with the changes of the one it changed', async () => {
  const { target } = await ask(
    `query ($at: TargetSelectorInput!) {
      target(reference: { bySelector: $at }) {
        schemaVersions(first: 50) { edges { node { ${version} meta { commit } } } }
      }
    }`,
    { at },
  );
  const versions = target.schemaVersions.edges.map(({ node }: any) => node);
  const nameOf = (diff: any) => (diff.subgraphVersion ?? diff.removedSubgraphVersion).serviceName;

  const [latest] = versions;
  const names = latest.subgraphDiffs.map(nameOf);
  expect(names).toEqual([...names].sort());
  const changed = latest.subgraphDiffs.filter(
    (diff: any) => diff.__typename === 'SubgraphDiffChanged',
  );
  expect(changed.map(nameOf)).toEqual(latest.origin.publishedSubgraphs.map((one: any) => one.name));
  expect(changed[0].changes).toEqual(latest.schemaChanges);
  expect(changed[0].subgraphVersion.revision).toBe(latest.meta.commit);
  expect(changed[0].subgraphVersion.sdl).not.toBe(changed[0].previousSubgraphVersion.sdl);
  expect(changed[0].subgraphVersion.url).toContain(changed[0].subgraphVersion.serviceName);

  const removal = versions.find(
    (one: any) => one.origin.__typename === 'SchemaVersionSubgraphRemoveOrigin',
  );
  expect(
    removal.subgraphDiffs
      .filter((diff: any) => diff.__typename === 'SubgraphDiffRemoved')
      .map(nameOf),
  ).toEqual(removal.origin.removedSubgraphs.map((one: any) => one.name));

  // The first version has nothing before it: every service is new.
  expect(
    versions.at(-1).subgraphDiffs.every((diff: any) => diff.__typename === 'SubgraphDiffAdded'),
  ).toBe(true);
});

test('a monolith has no services to tell apart', async () => {
  const { organization } = await ask(
    `{ organization(reference: { bySelector: { organizationSlug: "acme" } }) {
      projects { edges { node { type targets { edges { node {
        latestSchemaVersion { subgraphDiffs { __typename } }
      } } } } } }
    } }`,
  );
  const single = organization.projects.edges
    .map(({ node }: any) => node)
    .filter((project: any) => project.type === 'SINGLE')
    .flatMap((project: any) => project.targets.edges.map(({ node }: any) => node))
    .filter((target: any) => target.latestSchemaVersion);
  expect(single.length).toBeGreaterThan(0);
  expect(single.every((target: any) => target.latestSchemaVersion.subgraphDiffs === null)).toBe(
    true,
  );
});

test('a check says what it was compared with, the rule it was weighed by and where a break was seen', async () => {
  const seenIn = `affectedTargets { count operationCount target { slug target { slug } } }`;
  const { target } = await ask(
    `query ($at: TargetSelectorInput!) {
      target(reference: { bySelector: $at }) {
        schemaChecks(first: 50) { edges { node {
          serviceName previousSchemaSDL
          schemaVersion { sdl supergraph }
          baseline { sdl publicSdl supergraphSdl compositionErrors { message } meta { commit } }
          conditionalBreakingChangeMetadata {
            period { from to }
            settings {
              retentionInDays breakingChangeFormula excludedClientNames
              targets { slug target { slug } }
            }
            usage { totalRequestCount totalRequestCountFormatted }
          }
          breakingSchemaChanges { edges { node {
            usageStatistics { ${seenIn} topAffectedOperations { name count ${seenIn} } }
          } } }
        } } }
      }
    }`,
    { at },
  );
  const checks = target.schemaChecks.edges.map(({ node }: any) => node);
  for (const check of checks) {
    expect(check.baseline).toMatchObject({
      sdl: check.previousSchemaSDL,
      publicSdl: check.schemaVersion.sdl,
      supergraphSdl: check.schemaVersion.supergraph,
      compositionErrors: null,
    });
    expect(check.baseline.meta.commit).toMatch(/^[0-9a-f]{7}$/);
  }

  const [{ conditionalBreakingChangeMetadata: rule }] = checks;
  expect(rule.settings).toEqual({
    retentionInDays: 30,
    breakingChangeFormula: 'PERCENTAGE',
    excludedClientNames: ['back-office'],
    targets: ['production', 'staging'].map(slug => ({ slug, target: { slug } })),
  });
  expect(new Date(rule.period.to).getTime() - new Date(rule.period.from).getTime()).toBe(
    30 * 24 * 3_600_000,
  );
  expect(rule.usage.totalRequestCount).toBeGreaterThan(0);

  const used = checks
    .flatMap((check: any) => check.breakingSchemaChanges?.edges ?? [])
    .map(({ node }: any) => node.usageStatistics)
    .filter(Boolean);
  expect(used.length).toBeGreaterThan(0);
  const sum = (list: any[]) => list.reduce((total, one) => total + one.count, 0);
  for (const statistics of used) {
    expect(statistics.affectedTargets.length).toBeGreaterThan(0);
    expect(sum(statistics.affectedTargets)).toBeCloseTo(sum(statistics.topAffectedOperations), 5);
    expect(statistics.affectedTargets.map((seen: any) => seen.count)).toEqual(
      statistics.affectedTargets
        .map((seen: any) => seen.count)
        .sort((a: number, b: number) => b - a),
    );
    for (const seen of statistics.affectedTargets) {
      expect(['production', 'staging']).toContain(seen.target.slug);
      expect(seen.operationCount).toBeGreaterThan(0);
    }
    for (const operation of statistics.topAffectedOperations) {
      expect(sum(operation.affectedTargets)).toBeCloseTo(operation.count, 5);
      expect(operation.affectedTargets.every((seen: any) => seen.operationCount === null)).toBe(
        true,
      );
    }
  }
});

test('a target whose rule is off has no rule to tell of, and no targets a break was seen in', async () => {
  const { target } = await ask(
    `query ($at: TargetSelectorInput!) {
      target(reference: { bySelector: $at }) {
        conditionalBreakingChangeConfiguration { isEnabled }
        schemaChecks(first: 50) { edges { node {
          conditionalBreakingChangeMetadata { period { from } }
          breakingSchemaChanges { edges { node { usageStatistics { affectedTargets { count } } } } }
        } } }
      }
    }`,
    { at: { ...at, projectSlug: 'inventory' } },
  );
  expect(target.conditionalBreakingChangeConfiguration.isEnabled).toBe(false);
  const checks = target.schemaChecks.edges.map(({ node }: any) => node);
  expect(checks.length).toBeGreaterThan(0);
  expect(checks.every((check: any) => check.conditionalBreakingChangeMetadata === null)).toBe(true);
  expect(
    checks
      .flatMap((check: any) => check.breakingSchemaChanges?.edges ?? [])
      .every(({ node }: any) => (node.usageStatistics?.affectedTargets ?? null) === null),
  ).toBe(true);
});
