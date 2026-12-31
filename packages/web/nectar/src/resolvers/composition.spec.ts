import { parse } from 'graphql';
import { createNectar } from '../nectar';
import { demoWorld } from '../world';
import { compositionVersions, reportOf } from '../world/composition';
import { createWorld } from '../world/world';

const now = new Date('2026-12-16T15:20:00Z');
const project = { bySelector: { organizationSlug: 'acme', projectSlug: 'storefront-api' } };
const targetOf = (targetSlug: string) => ({ bySelector: { ...project.bySelector, targetSlug } });

const Page = parse(/* GraphQL */ `
  query Page($project: ProjectReferenceInput!) {
    compositionVersions {
      id
      name
      defaultFrom
      selectableUntil
      removedAt
    }
    project(reference: $project) {
      compositionVersion {
        name
      }
      nextCompositionVersion {
        name
      }
      targets {
        edges {
          node {
            slug
            schemaVersionsCount
            composition {
              version {
                name
              }
              pinnedVersion {
                name
              }
              movesAt
              upgradeReport {
                status
                isOutOfDate
                supergraphChanged
                errors {
                  message
                }
                contracts {
                  status
                }
              }
            }
          }
        }
      }
    }
  }
`);
const Move = parse(/* GraphQL */ `
  mutation Move($input: UpdateTargetCompositionVersionInput!) {
    updateTargetCompositionVersion(input: $input) {
      error {
        message
      }
    }
  }
`);
const Default = parse(/* GraphQL */ `
  mutation Default($input: UpdateProjectCompositionVersionInput!) {
    updateProjectCompositionVersion(input: $input) {
      error {
        message
      }
    }
  }
`);
const Run = parse(/* GraphQL */ `
  mutation Run($input: RunCompositionUpgradeReportInput!) {
    runCompositionUpgradeReport(input: $input) {
      ok {
        report {
          status
          ranAt
        }
      }
    }
  }
`);
const Method = parse(/* GraphQL */ `
  mutation Method($input: UpdateSchemaCompositionInput!) {
    updateSchemaComposition(input: $input) {
      ok {
        updatedProject {
          slug
        }
      }
    }
  }
`);

const page = (nectar: ReturnType<typeof createNectar>) => {
  const result = nectar.query(Page, { project });
  expect(result.errors).toBeUndefined();
  const data = result.data as any;
  const targets = Object.fromEntries(
    data.project.targets.edges.map((edge: any) => [edge.node.slug, edge.node]),
  );
  return { versions: data.compositionVersions, project: data.project, targets };
};

test('what is written about the newest version fits the schemas it is written about', () => {
  const world = createWorld(demoWorld);
  for (const organization of world.everyOrganization) {
    for (const target of world.projectsOf(organization).flatMap(one => world.targetsOf(one))) {
      const { upgrade, contracts = [], compositionVersion } = target.data;
      const report = reportOf(target)!;
      for (const [served] of upgrade?.supergraph ?? []) {
        expect(report.served?.composed.supergraph).toContain(served);
      }
      for (const name of Object.keys(upgrade?.contracts ?? {})) {
        expect(contracts.map(contract => contract.name)).toContain(name);
      }
      if (compositionVersion !== undefined) {
        expect(compositionVersions.map(version => version.number)).toContain(compositionVersion);
      }
    }
  }
});

test('targets compose on what they are set to, or on their project’s version, with a date to move', () => {
  const { versions, project: storefront, targets } = page(createNectar({ now }));

  expect(versions.map((version: any) => version.name)).toEqual(['Composition 1', 'Composition 2']);
  expect(versions[1].defaultFrom).toBe('2027-01-14T00:00:00.000Z');
  expect(storefront.compositionVersion.name).toBe('Composition 1');
  expect(storefront.nextCompositionVersion.name).toBe('Composition 2');

  expect(targets.staging.composition).toMatchObject({
    version: { name: 'Composition 2' },
    pinnedVersion: { name: 'Composition 2' },
    movesAt: null,
    upgradeReport: { status: 'READY', supergraphChanged: true },
  });
  expect(targets.production.composition).toMatchObject({
    version: { name: 'Composition 1' },
    pinnedVersion: null,
    movesAt: versions[1].defaultFrom,
    upgradeReport: { status: 'FAILS', supergraphChanged: null },
  });
  expect(targets.production.composition.upgradeReport.errors).toHaveLength(1);
  expect(
    targets.production.composition.upgradeReport.contracts.map((one: any) => one.status),
  ).toEqual(['SKIPPED', 'SKIPPED']);
  expect(targets['load-test'].composition.upgradeReport.status).toBe('NOT_TRIED');
});

test('moving a target recomposes it: a new version when it composes, none when it does not', () => {
  const nectar = createNectar({ now });
  const before = page(nectar);
  const next = before.versions[1].id;

  const tried = nectar.mutate(Run, { input: { target: targetOf('load-test') } });
  expect((tried.data as any).runCompositionUpgradeReport.ok.report).toEqual({
    status: 'READY',
    ranAt: '2026-12-16T15:20:00.000Z',
  });

  nectar.mutate(Move, { input: { target: targetOf('preview'), versionId: next } });
  nectar.mutate(Move, { input: { target: targetOf('production'), versionId: next } });
  const moved = page(nectar).targets;
  expect(moved.preview.schemaVersionsCount).toBe(before.targets.preview.schemaVersionsCount + 1);
  expect(moved.preview.composition.version.name).toBe('Composition 2');
  expect(moved.production.schemaVersionsCount).toBe(before.targets.production.schemaVersionsCount);
  expect(moved.production.composition.version.name).toBe('Composition 2');

  // The project default moves only what follows it.
  nectar.mutate(Move, { input: { target: targetOf('production'), versionId: null } });
  nectar.mutate(Default, { input: { project, versionId: next } });
  const after = page(nectar);
  expect(after.project.nextCompositionVersion).toBe(null);
  expect(after.targets['load-test'].schemaVersionsCount).toBe(
    before.targets['load-test'].schemaVersionsCount + 1,
  );
  expect(after.targets.staging.schemaVersionsCount).toBe(
    before.targets.staging.schemaVersionsCount,
  );
});

test('leaving native composition forgets the versions that were chosen', () => {
  const nectar = createNectar({ now });
  const input = (method: object) => ({ project, method });
  nectar.mutate(Method, { input: input({ legacy: true }) });
  const legacy = nectar.query(Page, { project }).data as any;
  expect(legacy.project.compositionVersion).toBe(null);
  expect(legacy.project.targets.edges[0].node.composition).toBe(null);

  nectar.mutate(Method, { input: input({ native: true }) });
  const { targets } = page(nectar);
  expect(targets.staging.composition).toMatchObject({
    version: { name: 'Composition 1' },
    pinnedVersion: null,
  });
});
