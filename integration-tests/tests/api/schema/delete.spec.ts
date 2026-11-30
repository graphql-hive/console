import 'reflect-metadata';
import asyncRetry from 'async-retry';
import { parse, print } from 'graphql';
import { updateSchemaComposition } from 'testkit/flow';
import { AlertChannelType, AlertType, ProjectType } from 'testkit/gql/graphql';
import { generateMockEndpoint, getRecordedRequests } from 'testkit/mock-server';
import { initSeed } from 'testkit/seed';
import { assertNonNull, getServiceHost } from 'testkit/utils';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { SchemaVersionStore } from '@hive/api/modules/schema/providers/schema-version-store';
import { invariant } from '@hive/service-common';
import { createStorage } from '@hive/storage';
import { sortSDL } from '@theguild/federation-composition';

function connectionString() {
  const {
    POSTGRES_USER = 'postgres',
    POSTGRES_PASSWORD = 'postgres',
    POSTGRES_HOST = 'localhost',
    POSTGRES_PORT = 5432,
    POSTGRES_DB = 'registry',
    POSTGRES_SSL = null,
    POSTGRES_CONNECTION_STRING = null,
    // eslint-disable-next-line no-process-env
  } = process.env;
  return (
    POSTGRES_CONNECTION_STRING ||
    `postgres://${POSTGRES_USER}:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:${POSTGRES_PORT}/${POSTGRES_DB}${
      POSTGRES_SSL ? '?sslmode=require' : '?sslmode=disable'
    }`
  );
}

const s3Client = new S3Client({
  endpoint: 'http://127.0.0.1:9000',
  region: 'us-east-1',
  credentials: {
    accessKeyId: 'minioadmin',
    secretAccessKey: 'minioadmin',
  },
  forcePathStyle: true,
});

async function fetchS3ObjectArtifact(
  bucketName: string,
  key: string,
): Promise<{ body: string; eTag: string }> {
  const getObjectCommand = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
  });
  const result = await s3Client.send(getObjectCommand);
  return {
    body: await result.Body!.transformToString(),
    eTag: result.ETag!,
  };
}

function normalizeSDL(sdl: string): string {
  return print(
    sortSDL(
      parse(sdl, {
        noLocation: true,
      }),
    ),
  );
}

test.concurrent(
  'can delete a service and updates the CDN when the super schema is still composable',
  async ({ expect }) => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject, organization } = await createOrg();
    const { createTargetAccessToken, target, project, addAlert, addAlertChannel } =
      await createProject(ProjectType.Federation);

    const readToken = await createTargetAccessToken({});

    const publishService1Result = await readToken
      .publishSchema({
        sdl: /* GraphQL */ `
          type Query {
            ping: String
          }
        `,
        service: 'foo',
        url: 'http://localhost:4000/graphql',
      })
      .then(r => r.expectNoGraphQLErrors());
    expect(publishService1Result.schemaPublish.__typename).toBe('SchemaPublishSuccess');

    const publishService2Result = await readToken
      .publishSchema({
        sdl: /* GraphQL */ `
          type Query {
            bruv: String
          }
        `,
        service: 'foo1',
        url: 'http://localhost:4000/graphql',
      })
      .then(r => r.expectNoGraphQLErrors());
    expect(publishService2Result.schemaPublish.__typename).toBe('SchemaPublishSuccess');

    let artifactContents = await fetchS3ObjectArtifact('artifacts', `artifact/${target.id}/sdl`);
    expect(normalizeSDL(artifactContents.body)).toMatch(
      normalizeSDL(/* GraphQL */ `
        type Query {
          bruv: String
          ping: String
        }
      `),
    );

    const webhook = await generateMockEndpoint();
    const channel = await addAlertChannel({
      name: 'test',
      organizationSlug: organization.slug,
      projectSlug: project.slug,
      type: AlertChannelType.Webhook,
      webhook: { endpoint: webhook.url },
    });
    invariant(channel.ok, 'Expected the alert channel to be created.');
    await addAlert({
      organizationSlug: organization.slug,
      projectSlug: project.slug,
      targetSlug: target.slug,
      channelId: channel.ok.addedAlertChannel.id,
      type: AlertType.SchemaChangeNotifications,
    });

    const deleteServiceResult = await readToken
      .deleteSchema('foo1')
      .then(r => r.expectNoGraphQLErrors());
    expect(deleteServiceResult.schemaDelete.__typename).toBe('SchemaDeleteSuccess');

    // Ensure CDN artifacts are updated.

    artifactContents = await fetchS3ObjectArtifact('artifacts', `artifact/${target.id}/sdl`);
    expect(normalizeSDL(artifactContents.body)).toMatch(
      normalizeSDL(/* GraphQL */ `
        type Query {
          ping: String
        }
      `),
    );

    // The schema change webhook lists the breaking changes of a delete as changes only.
    await asyncRetry(
      async () => {
        expect(await getRecordedRequests()).toContainEqual(
          expect.objectContaining({
            path: webhook.path,
            body: expect.objectContaining({
              json: expect.objectContaining({
                schema: expect.objectContaining({ valid: true }),
                changes: expect.arrayContaining([
                  expect.objectContaining({ criticality: 'BREAKING' }),
                ]),
                errors: [],
              }),
            }),
          }),
        );
      },
      { retries: 5, maxTimeout: 2000 },
    );
  },
);

test.concurrent(
  'the changes and schema sdl is persisted in the database when the super schema schema is composable',
  async ({ expect }) => {
    const seed = initSeed();
    const { createOrg } = await seed.createOwner();
    let storage: Awaited<ReturnType<typeof createStorage>> | undefined = undefined;

    try {
      storage = await createStorage(connectionString(), 1);
      const schemaVersions = new SchemaVersionStore(storage.pool);
      const graphStore = await seed.getGraphStore();
      const { createProject } = await createOrg();
      const { createTargetAccessToken, target } = await createProject(ProjectType.Federation);

      const readToken = await createTargetAccessToken({});

      const publishService1Result = await readToken
        .publishSchema({
          sdl: /* GraphQL */ `
            type Query {
              ping: String
            }
          `,
          service: 'foo',
          url: 'http://localhost:4000/graphql',
        })
        .then(r => r.expectNoGraphQLErrors());
      expect(publishService1Result.schemaPublish.__typename).toBe('SchemaPublishSuccess');

      const publishService2Result = await readToken
        .publishSchema({
          sdl: /* GraphQL */ `
            type Query {
              bruv: String
            }
          `,
          service: 'foo1',
          url: 'http://localhost:4000/graphql',
        })
        .then(r => r.expectNoGraphQLErrors());
      expect(publishService2Result.schemaPublish.__typename).toBe('SchemaPublishSuccess');

      const deleteServiceResult = await readToken
        .deleteSchema('foo1')
        .then(r => r.expectNoGraphQLErrors());
      expect(deleteServiceResult.schemaDelete.__typename).toBe('SchemaDeleteSuccess');

      const graph = await graphStore.findGraphForTargetIdByName(target.id, 'default');
      invariant(graph, 'Graph must exist.');
      const latestVersion = await schemaVersions.getMaybeLatestSchemaVersionForGraph(graph, {
        withSDL: true,
      });
      assertNonNull(latestVersion);

      expect(latestVersion.compositeSchemaSDL).toMatchInlineSnapshot(`
        type Query {
          ping: String
        }
      `);
      expect(latestVersion.schemaCompositionErrors).toEqual(null);
      expect(latestVersion.hasPersistedSchemaChanges).toEqual(true);
      expect(latestVersion.isComposable).toEqual(true);

      const changes = await schemaVersions.getSchemaSchangesForSchemaVersion(latestVersion);

      if (Array.isArray(changes) === false) {
        throw new Error('No changes were persisted in the database.');
      }

      expect(changes[0]).toMatchInlineSnapshot(`
        {
          affectedAppDeployments: null,
          approvalMetadata: null,
          breakingChangeSchemaCoordinate: Query.bruv,
          criticality: BREAKING,
          id: b3cb5845edf64492571c7b5c5857b7f9,
          isSafeBasedOnUsage: false,
          message: Field 'bruv' was removed from object type 'Query',
          meta: {
            isRemovedFieldDeprecated: false,
            removedFieldName: bruv,
            typeName: Query,
            typeType: object type,
          },
          path: Query.bruv,
          reason: Removing a field is a breaking change. It is preferable to deprecate the field before removing it. This applies to removed union fields as well, since removal breaks client operations that contain fragments that reference the removed type through direct (... on RemovedType) or indirect means such as __typename in the consumers.,
          type: FIELD_REMOVED,
          usageStatistics: null,
        }
      `);
    } finally {
      await storage?.destroy();
    }
  },
);

test.concurrent(
  'composition error is persisted in the database when the supergraph is not composable',
  async ({ expect }) => {
    const seed = initSeed();
    let storage: Awaited<ReturnType<typeof createStorage>> | undefined = undefined;

    try {
      storage = await createStorage(connectionString(), 1);
      const graphStore = await seed.getGraphStore();
      const schemaVersions = new SchemaVersionStore(storage.pool);
      const { createOrg, ownerToken } = await seed.createOwner();
      const { createProject, organization } = await createOrg();
      const { createTargetAccessToken, project, target, setNativeFederation } = await createProject(
        ProjectType.Federation,
      );

      const readToken = await createTargetAccessToken({});

      await updateSchemaComposition(
        {
          project: {
            bySelector: {
              projectSlug: project.slug,
              organizationSlug: organization.slug,
            },
          },
          method: {
            external: {
              endpoint: `http://${await getServiceHost('composition_federation_2', 3069, false)}/compose`,
              // eslint-disable-next-line no-process-env
              secret: process.env.EXTERNAL_COMPOSITION_SECRET!,
            },
          },
        },
        ownerToken,
      ).then(r => r.expectNoGraphQLErrors());
      // Disable Native Federation v2 composition to allow the external composition to take place
      await setNativeFederation(false);

      const publishService1Result = await readToken
        .publishSchema({
          sdl: /* GraphQL */ `
            type Query {
              ping: String
            }
          `,
          service: 'foo',
          url: 'http://localhost:4000/graphql',
        })
        .then(r => r.expectNoGraphQLErrors());

      expect(publishService1Result.schemaPublish.__typename).toBe('SchemaPublishSuccess');

      const publishService2Result = await readToken
        .publishSchema({
          sdl: /* GraphQL */ `
            type Query {
              bruv: String
            }

            type User @key(fields: "IDONOTEXIST") {
              id: String
            }
          `,
          service: 'foo1',
          url: 'http://localhost:4000/graphql',
        })
        .then(r => r.expectNoGraphQLErrors());
      expect(publishService2Result.schemaPublish.__typename).toBe('SchemaPublishSuccess');

      const publishService1Result2 = await readToken
        .publishSchema({
          sdl: /* GraphQL */ `
            type Query {
              ping: String
            }

            type Brrrt @key(fields: "sdasdasd") {
              id: String
            }
          `,
          service: 'foo',
          url: 'http://localhost:4000/graphql',
        })
        .then(r => r.expectNoGraphQLErrors());
      expect(publishService1Result2.schemaPublish.__typename).toBe('SchemaPublishSuccess');

      const deleteServiceResult = await readToken
        .deleteSchema('foo')
        .then(r => r.expectNoGraphQLErrors());
      expect(deleteServiceResult.schemaDelete.__typename).toBe('SchemaDeleteSuccess');

      const graph = await graphStore.findGraphForTargetIdByName(target.id, 'default');
      invariant(graph, 'Graph must exist.');
      const latestVersion = await schemaVersions.getMaybeLatestSchemaVersionForGraph(graph, {
        withSDL: true,
      });
      assertNonNull(latestVersion);

      expect(latestVersion.compositeSchemaSDL).toEqual(null);
      expect(latestVersion.schemaCompositionErrors).toMatchInlineSnapshot(`
        [
          {
            message: [foo1] On type "User", for @key(fields: "IDONOTEXIST"): Cannot query field "IDONOTEXIST" on type "User" (the field should either be added to this subgraph or, if it should not be resolved by this subgraph, you need to add it to this subgraph with @external).,
            source: composition,
          },
        ]
      `);
    } finally {
      await storage?.destroy();
    }
  },
);
