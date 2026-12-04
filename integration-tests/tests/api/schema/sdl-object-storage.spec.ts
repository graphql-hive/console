import 'reflect-metadata';
import { createHash } from 'node:crypto';
import { createContract, schemaPush } from 'testkit/flow';
import { ProjectType } from 'testkit/gql/graphql';
import { sdlObjectBuckets } from 'testkit/schema-version-store';
import { initSeed } from 'testkit/seed';
import { z } from 'zod';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { psql, type PostgresDatabasePool } from '@hive/postgres';

/**
 * Every SDL the server writes to Postgres must also be stored in the primary S3 bucket and the
 * mirror under `sdl/<organization id>/sha256/<sha256 of the SDL>`. The row stores that hash.
 */

const s3Client = new S3Client({
  endpoint: 'http://127.0.0.1:9000',
  region: 'us-east-1',
  credentials: {
    accessKeyId: 'minioadmin',
    secretAccessKey: 'minioadmin',
  },
  forcePathStyle: true,
});

const StoredSdlModel = z.object({
  column: z.string(),
  sdl: z.string(),
  sha256: z.string().nullable(),
});

type StoredSdl = z.infer<typeof StoredSdlModel>;

function sha256(sdl: string) {
  return createHash('sha256').update(sdl, 'utf-8').digest('hex');
}

/**
 * Loads every SDL Postgres stores for the target, labelled by the column it is stored in,
 * together with the hash the row references its S3 object by.
 */
async function loadStoredSdls(
  pool: PostgresDatabasePool,
  args: { targetId: string; projectId: string },
): Promise<Array<StoredSdl>> {
  const versionColumn = (sdlColumn: string, sha256Column: string) => psql`
    SELECT
      CASE WHEN "graph_metadata"->>'type' = 'contract' THEN 'contract_versions.' ELSE 'schema_versions.' END
        || ${sdlColumn}::text AS "column"
      , ${psql.identifier([sdlColumn])} AS "sdl"
      , ${psql.identifier([sha256Column])} AS "sha256"
    FROM "schema_versions"
    WHERE "target_id" = ${args.targetId} AND ${psql.identifier([sdlColumn])} IS NOT NULL
  `;

  // The "*_sdl_store_id" of checks is the SHA-256 of the SDL.
  const checkColumn = (table: 'schema_checks' | 'contract_checks', storeIdColumn: string) => psql`
    SELECT
      ${`${table}.${storeIdColumn.replace(/_sdl_store_id$/, '_sdl')}`}::text AS "column"
      , s."sdl" AS "sdl"
      , s."id" AS "sha256"
    FROM ${psql.identifier([table])} AS c
    ${
      table === 'contract_checks'
        ? psql`INNER JOIN "schema_checks" AS sc ON sc."id" = c."schema_check_id" AND sc."target_id" = ${args.targetId}`
        : psql``
    }
    INNER JOIN "sdl_store" AS s ON s."id" = c.${psql.identifier([storeIdColumn])}
    ${table === 'schema_checks' ? psql`WHERE c."target_id" = ${args.targetId}` : psql``}
  `;

  const rows = await pool.any(psql`
    ${versionColumn('composite_schema_sdl', 'composite_schema_sdl_sha256')}
    UNION ALL ${versionColumn('supergraph_sdl', 'supergraph_sdl_sha256')}
    UNION ALL ${versionColumn('base_schema', 'base_schema_sha256')}
    UNION ALL
      SELECT 'schema_log.sdl', "sdl", "sdl_sha256"
      FROM "schema_log"
      WHERE "project_id" = ${args.projectId} AND "sdl" IS NOT NULL
    UNION ALL
      SELECT 'targets.base_schema', "base_schema", "base_schema_sha256"
      FROM "targets"
      WHERE "id" = ${args.targetId} AND "base_schema" IS NOT NULL
    UNION ALL ${checkColumn('schema_checks', 'schema_sdl_store_id')}
    UNION ALL ${checkColumn('schema_checks', 'composite_schema_sdl_store_id')}
    UNION ALL ${checkColumn('schema_checks', 'supergraph_sdl_store_id')}
    UNION ALL ${checkColumn('schema_checks', 'baseline_schema_sdl_store_id')}
    UNION ALL ${checkColumn('schema_checks', 'baseline_composite_schema_sdl_store_id')}
    UNION ALL ${checkColumn('schema_checks', 'baseline_supergraph_sdl_store_id')}
    UNION ALL ${checkColumn('contract_checks', 'composite_schema_sdl_store_id')}
    UNION ALL ${checkColumn('contract_checks', 'supergraph_sdl_store_id')}
    UNION ALL ${checkColumn('contract_checks', 'baseline_composite_schema_sdl_store_id')}
    UNION ALL ${checkColumn('contract_checks', 'baseline_supergraph_sdl_store_id')}
  `);

  return z.array(StoredSdlModel).parse(rows);
}

async function fetchSdlObject(bucket: string, key: string) {
  const result = await s3Client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  return await result.Body!.transformToString();
}

/** Asserts that every SDL is referenced by its hash and stored in every bucket under that hash. */
async function expectSdlsInObjectStorage(organizationId: string, sdls: Array<StoredSdl>) {
  for (const { column, sdl, sha256: storedSha256 } of sdls) {
    expect({ column, sha256: storedSha256 }).toEqual({ column, sha256: sha256(sdl) });
  }

  const distinct = new Map(sdls.map(({ sdl }) => [sha256(sdl), sdl]));
  await Promise.all(
    Array.from(distinct).flatMap(([hash, sdl]) =>
      sdlObjectBuckets.map(async bucket => {
        const key = `sdl/${organizationId}/sha256/${hash}`;
        expect({ bucket, key, body: await fetchSdlObject(bucket, key) }).toEqual({
          bucket,
          key,
          body: sdl,
        });
      }),
    ),
  );
}

async function expectAllSchemaChecksInObjectStorage(pool: PostgresDatabasePool, targetId: string) {
  const flags = await pool.anyFirst(psql`
    SELECT "sdls_in_object_storage" FROM "schema_checks" WHERE "target_id" = ${targetId}
  `);
  expect(flags.length).toBeGreaterThan(0);
  expect(flags.every(flag => flag === true)).toBe(true);
}

function columnsOf(sdls: Array<StoredSdl>) {
  return Array.from(new Set(sdls.map(sdl => sdl.column))).sort();
}

test.concurrent(
  'stores the SDLs of a single schema project in S3: versions, base schema, schema log and checks',
  async ({ expect }) => {
    const seed = initSeed();
    const { createOrg } = await seed.createOwner();
    const { organization, createProject } = await createOrg();
    const { project, target, createTargetAccessToken, updateBaseSchema } = await createProject(
      ProjectType.Single,
    );
    const token = await createTargetAccessToken({});

    await updateBaseSchema(/* GraphQL */ `
      directive @auth on FIELD_DEFINITION
    `);

    for (const sdl of [
      /* GraphQL */ `
        type Query {
          ping: String @auth
        }
      `,
      /* GraphQL */ `
        type Query {
          ping: String @auth
          pong: String
        }
      `,
    ]) {
      const publish = await token.publishSchema({ sdl }).then(r => r.expectNoGraphQLErrors());
      expect(publish.schemaPublish.__typename).toBe('SchemaPublishSuccess');
    }

    // A failing check (breaking change) and a successful check.
    for (const sdl of [
      /* GraphQL */ `
        type Query {
          ping: String @auth
        }
      `,
      /* GraphQL */ `
        type Query {
          ping: String @auth
          pong: String
          foo: String
        }
      `,
    ]) {
      await token.checkSchema(sdl).then(r => r.expectNoGraphQLErrors());
    }

    await using db = await seed.createDbConnection();
    const sdls = await loadStoredSdls(db.pool, { targetId: target.id, projectId: project.id });

    expect(columnsOf(sdls)).toEqual(
      expect.arrayContaining([
        'schema_checks.composite_schema_sdl',
        'schema_checks.schema_sdl',
        'schema_log.sdl',
        'schema_versions.base_schema',
        'schema_versions.composite_schema_sdl',
        'targets.base_schema',
      ]),
    );
    await expectAllSchemaChecksInObjectStorage(db.pool, target.id);
    await expectSdlsInObjectStorage(organization.id, sdls);
  },
);

test.concurrent(
  'stores the SDLs of a federation project in S3: subgraphs, supergraph, contracts and checks',
  async ({ expect }) => {
    const seed = initSeed();
    const { createOrg, ownerToken } = await seed.createOwner();
    const { organization, createProject } = await createOrg();
    const { project, target, createTargetAccessToken } = await createProject(
      ProjectType.Federation,
    );
    const token = await createTargetAccessToken({});

    const linkHeader = /* GraphQL */ `
      extend schema
        @link(url: "https://specs.apollo.dev/link/v1.0")
        @link(url: "https://specs.apollo.dev/federation/v2.0", import: ["@tag", "@key"])
    `;

    const publishProducts = await token
      .publishSchema({
        sdl: /* GraphQL */ `
          ${linkHeader}
          type Query {
            products: [Product]
          }
          type Product @key(fields: "id") {
            id: ID!
            name: String @tag(name: "public")
          }
        `,
        service: 'products',
        url: 'http://products.com',
      })
      .then(r => r.expectNoGraphQLErrors());
    expect(publishProducts.schemaPublish.__typename).toBe('SchemaPublishSuccess');

    const contract = await createContract(
      {
        target: { byId: target.id },
        contractName: 'public',
        includeTags: ['public'],
        removeUnreachableTypesFromPublicApiSchema: true,
      },
      ownerToken,
    ).then(r => r.expectNoGraphQLErrors());
    expect(contract.createContract.error).toBeNull();

    const publishReviews = await token
      .publishSchema({
        sdl: /* GraphQL */ `
          ${linkHeader}
          type Query {
            reviews: [Review] @tag(name: "public")
          }
          type Review {
            id: ID! @tag(name: "public")
            body: String
          }
        `,
        service: 'reviews',
        url: 'http://reviews.com',
      })
      .then(r => r.expectNoGraphQLErrors());
    expect(publishReviews.schemaPublish.__typename).toBe('SchemaPublishSuccess');

    await token
      .checkSchema(
        /* GraphQL */ `
          ${linkHeader}
          type Query {
            reviews: [Review] @tag(name: "public")
          }
          type Review {
            id: ID! @tag(name: "public")
            body: String
            rating: Int @tag(name: "public")
          }
        `,
        'reviews',
      )
      .then(r => r.expectNoGraphQLErrors());

    await using db = await seed.createDbConnection();
    const sdls = await loadStoredSdls(db.pool, { targetId: target.id, projectId: project.id });

    expect(columnsOf(sdls)).toEqual(
      expect.arrayContaining([
        'contract_checks.composite_schema_sdl',
        'contract_checks.supergraph_sdl',
        'contract_versions.composite_schema_sdl',
        'contract_versions.supergraph_sdl',
        'schema_checks.composite_schema_sdl',
        'schema_checks.schema_sdl',
        'schema_checks.supergraph_sdl',
        'schema_log.sdl',
        'schema_versions.composite_schema_sdl',
        'schema_versions.supergraph_sdl',
      ]),
    );
    await expectAllSchemaChecksInObjectStorage(db.pool, target.id);
    await expectSdlsInObjectStorage(organization.id, sdls);
  },
);

test.concurrent('stores the SDL of a pushed schema revision in S3', async ({ expect }) => {
  const seed = initSeed();
  const { createOrg } = await seed.createOwner();
  const { organization, createProject } = await createOrg();
  const { target, createTargetAccessToken } = await createProject(ProjectType.Single);
  const token = await createTargetAccessToken({});

  const sdl = `type Query { revision${Date.now()}: String }`;
  const push = await schemaPush(
    { target: { byId: target.id }, revision: 'v1', sdl },
    token.secret,
  ).then(r => r.expectNoGraphQLErrors());
  expect(push.schemaPush.error).toBeNull();
  const digest = push.schemaPush.ok!.schemaRevision.digest;

  await using db = await seed.createDbConnection();
  const row = StoredSdlModel.parse(
    await db.pool.one(psql`
      SELECT 'sdl_artifacts.sdl' AS "column", "sdl", "sdl_sha256" AS "sha256"
      FROM "sdl_artifacts"
      WHERE "digest" = ${digest}
    `),
  );

  expect(row.sdl).toEqual(sdl);
  await expectSdlsInObjectStorage(organization.id, [row]);
});
