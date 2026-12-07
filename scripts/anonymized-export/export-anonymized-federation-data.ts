/**
 * Exports anonymized federation data, grouped by project:
 *
 * 1. the latest composable schema version of every target that uses Hive's native composition
 *    (no legacy Federation v1 or external composition; contract versions excluded), if it was
 *    created within the last `--version-max-age-days` days (default: a year), with its
 *    supergraph and public API schema,
 * 2. the subgraph schemas of those versions. Each schema log entry is fetched once and versions
 *    reference it by id; identical SDLs (e.g. the same subgraph in staging and production) are
 *    written once,
 * 3. the top `--operations` operations of each of those projects over the last `--days` days
 *    (default: 7), ranked by request count across the project's native-composition targets.
 *    `--days` only applies to operations.
 *
 * Everything goes through `anonymize-graphql.ts` with the key from HIVE_ANON_KEY. Use the same key
 * for every export that has to line up. Ids (organization, project, target, version, schema log,
 * operation hash) are mapped to keyed opaque ids, so references between files still work.
 *
 * This only reads from Postgres and ClickHouse.
 *
 * Usage:
 *   HIVE_ANON_KEY=$(cat anon.key) pnpm tsx scripts/anonymized-export/export-anonymized-federation-data.ts \
 *     --out <directory> [--days 7] [--operations 10000] [--version-max-age-days 365] \
 *     [--project <id>]...
 *
 * Connection settings are read from the environment, as in `packages/services/server/.env`:
 *   POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_HOST, POSTGRES_PORT, POSTGRES_DB, POSTGRES_SSL
 *   CLICKHOUSE_PROTOCOL, CLICKHOUSE_HOST, CLICKHOUSE_PORT, CLICKHOUSE_USERNAME,
 *   CLICKHOUSE_PASSWORD, CLICKHOUSE_DB
 *
 * Output, compressed into `<out>.tar.gz` at the end:
 *   manifest.json                       options, counts and failures
 *   projects/<projectId>/
 *     versions.jsonl                    { id, organizationId, targetId, createdAt, isComposable,
 *                                         subgraphs: [{ name, schemaId }],
 *                                         supergraphSdl, compositeSchemaSdl }
 *     subgraphs.jsonl                   { id, name, url, createdAt, sdl }
 *     operations.jsonl                  { targetId, hash, name, kind, count, body }
 *     sdl/<sha256>.graphqls             schemas, named by the SHA-256 of the anonymized SDL
 *
 * `supergraphSdl`, `compositeSchemaSdl` and `sdl` are paths relative to the project directory, e.g.
 * `sdl/3f9a....graphqls`. Identical schemas are written once. The file name hashes the anonymized
 * SDL, never the original: a hash of the original would let anyone holding a schema confirm that
 * it is part of the export.
 *
 * A document the anonymizer cannot handle (e.g. an unsupported spec) is exported as `null` and
 * counted in the manifest. The reason is printed locally only: error messages can quote names.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createWriteStream, mkdirSync, writeFileSync, type WriteStream } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { z } from 'zod';
import { sql, toQueryParams, type SqlStatement } from '@hive/clickhouse';
import { createPostgresDatabasePool, psql, type PostgresDatabasePool } from '@hive/postgres';
import { createAnonymizer, type Anonymizer } from './anonymize-graphql';

const VERSION_SDL_BATCH = 50;
const VERSION_SUBGRAPHS_BATCH = 500;
const SUBGRAPH_SDL_BATCH = 200;
const OPERATION_DETAILS_BATCH = 1000;

// ---------------------------------------------------------------------------------------------
// Setup

function env(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') throw new Error(`Missing environment variable ${name}`);
  return value;
}

function positiveInt(value: string, flag: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${flag} must be a positive integer`);
  }
  return parsed;
}

function parseOptions() {
  const { values } = parseArgs({
    options: {
      days: { type: 'string', default: '7' },
      'version-max-age-days': { type: 'string', default: '365' },
      operations: { type: 'string', default: '10000' },
      project: { type: 'string', multiple: true },
      out: { type: 'string' },
    },
  });
  // No default: an export should not land inside the repository by accident.
  if (!values.out) throw new Error('--out <directory> is required');
  return {
    days: positiveInt(values.days, '--days'),
    versionMaxAgeDays: positiveInt(values['version-max-age-days'], '--version-max-age-days'),
    operationsPerProject: positiveInt(values.operations, '--operations'),
    projectIds: values.project ?? [],
    out: values.out,
  };
}

async function createPostgres(): Promise<PostgresDatabasePool> {
  return createPostgresDatabasePool({
    connectionParameters: {
      user: env('POSTGRES_USER'),
      password: process.env.POSTGRES_PASSWORD,
      host: env('POSTGRES_HOST'),
      port: Number(env('POSTGRES_PORT')),
      db: env('POSTGRES_DB'),
      ssl: process.env.POSTGRES_SSL === '1' || process.env.POSTGRES_SSL === 'true',
    },
    maximumPoolSize: 2,
  });
}

function createClickHouse() {
  const endpoint = `${process.env.CLICKHOUSE_PROTOCOL ?? 'http'}://${env('CLICKHOUSE_HOST')}:${env('CLICKHOUSE_PORT')}/`;
  const authorization = `Basic ${Buffer.from(
    `${env('CLICKHOUSE_USERNAME')}:${process.env.CLICKHOUSE_PASSWORD ?? ''}`,
  ).toString('base64')}`;

  /** Parameters go into the multipart body, so long `IN (...)` lists don't hit URL limits. */
  return async function query<T extends z.ZodType>(
    statement: SqlStatement,
    row: T,
  ): Promise<Array<z.infer<T>>> {
    const body = new FormData();
    body.set('query', statement.sql);
    for (const [key, value] of Object.entries(toQueryParams(statement))) body.set(key, value);

    const url = new URL(endpoint);
    url.searchParams.set('default_format', 'JSON');
    url.searchParams.set('output_format_json_quote_64bit_integers', '1');
    if (process.env.CLICKHOUSE_DB) url.searchParams.set('database', process.env.CLICKHOUSE_DB);

    const response = await fetch(url, { method: 'POST', body, headers: { authorization } });
    if (!response.ok) {
      throw new Error(`ClickHouse responded ${response.status}: ${await response.text()}`);
    }
    const json = z.object({ data: z.array(z.unknown()) }).parse(await response.json());
    return z.array(row).parse(json.data);
  };
}

type ClickHouseQuery = ReturnType<typeof createClickHouse>;

// ---------------------------------------------------------------------------------------------
// Output

function chunks<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

function createJsonLines(path: string) {
  const stream: WriteStream = createWriteStream(path);
  let count = 0;
  return {
    get count() {
      return count;
    },
    async write(record: unknown) {
      count++;
      if (!stream.write(`${JSON.stringify(record)}\n`)) await once(stream, 'drain');
    },
    async close() {
      stream.end();
      await once(stream, 'finish');
    },
  };
}

/** Runs one anonymization step; on failure logs locally and returns `null`. */
function createSafe(failures: Record<string, number>) {
  return function safe<T>(kind: string, id: string, fn: () => T): T | null {
    try {
      return fn();
    } catch (error) {
      failures[kind] = (failures[kind] ?? 0) + 1;
      console.warn(
        `[skip] ${kind} ${id}: ${error instanceof Error ? error.message.split('\n')[0] : error}`,
      );
      return null;
    }
  };
}

// ---------------------------------------------------------------------------------------------
// Postgres

const isoDate = z.string().transform(value => new Date(value).toISOString());

const VersionRow = z.object({
  id: z.string(),
  organizationId: z.string(),
  projectId: z.string(),
  targetId: z.string(),
  createdAt: isoDate,
  isComposable: z.boolean(),
});
type VersionRow = z.infer<typeof VersionRow>;

/**
 * Targets composed by Hive's own composition (`@theguild/federation-composition`), mirroring
 * `checkProjectNativeFederationSupport`: a federation project with native federation enabled
 * (NULL means legacy), and a target the organization hasn't forced back to legacy composition.
 * Native takes precedence over external composition, and enabling either one disables the other,
 * so projects with external composition are excluded as well.
 *
 * Expects `"t"` (targets), `"p"` (projects) and `"o"` (organizations) in scope. This reflects the
 * current settings, not the ones at the time a version was composed.
 */
const nativeCompositionTarget = psql`
  "p"."type" = 'FEDERATION'
  AND "p"."native_federation" IS TRUE
  AND NOT (
    COALESCE("o"."feature_flags" -> 'forceLegacyCompositionInTargets', '[]'::jsonb)
      @> to_jsonb("t"."id"::text)
  )
`;

/**
 * The latest composable version of every native-composition target, if it was created within the
 * last `maxAgeDays` days. Composable versions are the ones the CDN serves and the only ones with
 * a supergraph. The lateral subquery matches the `schema_versions_cursor_pagination_composable`
 * index (`target_id, created_at DESC, id DESC WHERE is_composable`).
 */
async function fetchLatestVersions(
  pg: PostgresDatabasePool,
  maxAgeDays: number,
  projectIds: string[],
) {
  const rows = await pg.any(psql`/* exportFederationLatestVersions */
    SELECT
      "sv"."id"
      , "p"."org_id" AS "organizationId"
      , "p"."id" AS "projectId"
      , "t"."id" AS "targetId"
      , to_json("sv"."created_at") #>> '{}' AS "createdAt"
      , "sv"."is_composable" AS "isComposable"
    FROM "targets" AS "t"
    INNER JOIN "projects" AS "p" ON "p"."id" = "t"."project_id"
    INNER JOIN "organizations" AS "o" ON "o"."id" = "p"."org_id"
    INNER JOIN LATERAL (
      SELECT "id", "created_at", "is_composable"
      FROM "schema_versions"
      WHERE
        "target_id" = "t"."id"
        AND "is_composable" = TRUE
        AND "source_schema_version_id" IS NULL
      ORDER BY "created_at" DESC, "id" DESC
      LIMIT 1
    ) AS "sv" ON TRUE
    WHERE
      ${nativeCompositionTarget}
      AND "sv"."created_at" >= now() - make_interval(days => ${maxAgeDays})
      ${projectIds.length ? psql`AND "p"."id" = ANY(${psql.array(projectIds, 'uuid')})` : psql``}
    ORDER BY "p"."id", "sv"."created_at" ASC
  `);
  return z.array(VersionRow).parse(rows);
}

async function fetchVersionSdls(pg: PostgresDatabasePool, versionIds: string[]) {
  const rows = await pg.any(psql`/* exportFederationVersionSdls */
    SELECT
      "id"
      , "supergraph_sdl" AS "supergraphSdl"
      , "composite_schema_sdl" AS "compositeSchemaSdl"
    FROM "schema_versions"
    WHERE "id" = ANY(${psql.array(versionIds, 'uuid')})
  `);
  return z
    .array(
      z.object({
        id: z.string(),
        supergraphSdl: z.string().nullable(),
        compositeSchemaSdl: z.string().nullable(),
      }),
    )
    .parse(rows);
}

/** Every subgraph of each version, without SDL: a version references all of its subgraphs. */
async function fetchVersionSubgraphs(pg: PostgresDatabasePool, versionIds: string[]) {
  const rows = await pg.any(psql`/* exportFederationVersionSubgraphs */
    SELECT
      "svl"."version_id" AS "versionId"
      , "sl"."id" AS "schemaLogId"
      , lower("sl"."service_name") AS "serviceName"
    FROM "schema_version_to_log" AS "svl"
    INNER JOIN "schema_log" AS "sl" ON "sl"."id" = "svl"."action_id"
    WHERE
      "svl"."version_id" = ANY(${psql.array(versionIds, 'uuid')})
      AND "sl"."action" = 'PUSH'
  `);
  return z
    .array(
      z.object({
        versionId: z.string(),
        schemaLogId: z.string(),
        serviceName: z.string().nullable(),
      }),
    )
    .parse(rows);
}

async function fetchSubgraphSdls(pg: PostgresDatabasePool, schemaLogIds: string[]) {
  const rows = await pg.any(psql`/* exportFederationSubgraphSdls */
    SELECT
      "sl"."id"
      , lower("sl"."service_name") AS "serviceName"
      , "sl"."service_url" AS "serviceUrl"
      , to_json("sl"."created_at") #>> '{}' AS "createdAt"
      , COALESCE("sl"."sdl", "sa"."sdl") AS "sdl"
    FROM "schema_log" AS "sl"
    LEFT JOIN "schema_revisions" AS "sr" ON "sr"."id" = "sl"."schema_revision_id"
    LEFT JOIN "sdl_artifacts" AS "sa" ON "sa"."digest" = "sr"."digest"
    WHERE "sl"."id" = ANY(${psql.array(schemaLogIds, 'uuid')})
  `);
  return z
    .array(
      z.object({
        id: z.string(),
        serviceName: z.string().nullable(),
        serviceUrl: z.string().nullable(),
        createdAt: isoDate,
        sdl: z.string().nullable(),
      }),
    )
    .parse(rows);
}

async function fetchTargetIds(pg: PostgresDatabasePool, projectId: string) {
  const rows = await pg.anyFirst(psql`/* exportFederationTargets */
    SELECT "t"."id"
    FROM "targets" AS "t"
    INNER JOIN "projects" AS "p" ON "p"."id" = "t"."project_id"
    INNER JOIN "organizations" AS "o" ON "o"."id" = "p"."org_id"
    WHERE
      "t"."project_id" = ${projectId}
      AND ${nativeCompositionTarget}
  `);
  return z.array(z.string()).parse(rows);
}

// ---------------------------------------------------------------------------------------------
// ClickHouse

const count = z.union([z.string(), z.number()]).transform(Number);

/** Same source as the Insights pages: daily counts of regular and subscription operations. */
async function fetchTopOperations(
  clickhouse: ClickHouseQuery,
  targetIds: string[],
  days: number,
  limit: number,
) {
  const daily = (table: string) => sql`
    SELECT "hash", "target", "total"
    FROM ${sql.raw(`"${table}"`)}
    PREWHERE
      "target" IN (${sql.array(targetIds, 'String')})
      AND "timestamp" >= toStartOfDay(now() - toIntervalDay(${sql.raw(String(days))}))
  `;
  return clickhouse(
    sql`
      -- ClickHouse aliases are visible in the whole SELECT, so none of them may reuse a column
      -- name used inside an aggregate (\`sum("count") AS "count"\` would nest aggregates).
      SELECT
        "hash"
        , sum("target_total") AS "operation_total"
        , argMax("target_id", "target_total") AS "top_target"
      FROM (
        SELECT "hash", "target" AS "target_id", sum("total") AS "target_total"
        FROM (
          ${daily('operations_daily')}
          UNION ALL
          ${daily('subscription_operations_daily')}
        )
        GROUP BY "hash", "target_id"
      )
      GROUP BY "hash"
      ORDER BY "operation_total" DESC, "hash" ASC
      LIMIT ${sql.raw(String(limit))}
    `,
    z
      .object({ hash: z.string(), operation_total: count, top_target: z.string() })
      .transform(row => ({ hash: row.hash, count: row.operation_total, target: row.top_target })),
  );
}

async function fetchOperationDetails(
  clickhouse: ClickHouseQuery,
  targetIds: string[],
  hashes: string[],
) {
  return clickhouse(
    sql`
      SELECT
        "hash"
        , any("name") AS "operation_name"
        , any("operation_kind") AS "kind"
        , any("body") AS "operation_body"
      FROM "operation_collection"
      PREWHERE
        "target" IN (${sql.array(targetIds, 'String')})
        AND "hash" IN (${sql.longArray(hashes, 'String')})
      GROUP BY "hash"
    `,
    z
      .object({
        hash: z.string(),
        operation_name: z.string(),
        kind: z.string(),
        operation_body: z.string(),
      })
      .transform(row => ({
        hash: row.hash,
        name: row.operation_name,
        kind: row.kind,
        body: row.operation_body,
      })),
  );
}

// ---------------------------------------------------------------------------------------------
// Export

const PROGRESS_INTERVAL_MS = 5_000;

function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m${String(seconds % 60).padStart(2, '0')}s`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`;
}

/**
 * Console progress for one project. Long phases report `done/total` at most every
 * PROGRESS_INTERVAL_MS, so a large project never looks stuck and small ones stay quiet.
 * Only printed locally, so it uses the real project id.
 */
function createProgress(prefix: string) {
  const log = (message: string) => console.log(`${prefix} ${message}`);
  return {
    log,
    phase(name: string, total: number) {
      const started = Date.now();
      let reported = started;
      let done = 0;
      return {
        tick(amount = 1) {
          done += amount;
          const now = Date.now();
          if (done < total && now - reported >= PROGRESS_INTERVAL_MS) {
            reported = now;
            log(`${name}: ${done}/${total} (${formatDuration(now - started)})`);
          }
        },
        end() {
          log(`${name}: ${done}/${total} in ${formatDuration(Date.now() - started)}`);
        },
      };
    },
  };
}

type Progress = ReturnType<typeof createProgress>;

interface Context {
  anon: Anonymizer;
  pg: PostgresDatabasePool;
  clickhouse: ClickHouseQuery;
  safe: ReturnType<typeof createSafe>;
  days: number;
  operationsPerProject: number;
}

/** Content-addressed schema files of one project: `sdl/<sha256>.graphqls`. */
function createSdlStore(projectDir: string) {
  const dir = join(projectDir, 'sdl');
  mkdirSync(dir, { recursive: true });
  const written = new Set<string>();
  return {
    get count() {
      return written.size;
    },
    /** Writes the (already anonymized) SDL once and returns its path relative to the project. */
    async put(sdl: string): Promise<string> {
      const hash = createHash('sha256').update(sdl).digest('hex');
      const path = `sdl/${hash}.graphqls`;
      if (!written.has(hash)) {
        written.add(hash);
        await writeFile(join(projectDir, path), sdl);
      }
      return path;
    },
  };
}

async function exportProject(
  ctx: Context,
  projectId: string,
  versions: VersionRow[],
  projectDir: string,
  progress: Progress,
) {
  const { anon, pg, safe } = ctx;
  mkdirSync(projectDir, { recursive: true });
  const sdlStore = createSdlStore(projectDir);
  const store = async (sdl: string | null) => (sdl === null ? null : sdlStore.put(sdl));

  // version -> subgraph schema log entries (without SDL)
  const subgraphsByVersion = new Map<string, Array<{ name: string | null; schemaLogId: string }>>();
  const schemaLogIds = new Set<string>();
  const references = progress.phase('subgraph references', versions.length);
  for (const batch of chunks(
    versions.map(v => v.id),
    VERSION_SUBGRAPHS_BATCH,
  )) {
    for (const row of await fetchVersionSubgraphs(pg, batch)) {
      const list = subgraphsByVersion.get(row.versionId) ?? [];
      list.push({ name: row.serviceName, schemaLogId: row.schemaLogId });
      subgraphsByVersion.set(row.versionId, list);
      schemaLogIds.add(row.schemaLogId);
    }
    references.tick(batch.length);
  }
  references.end();
  const subgraphReferences = [...subgraphsByVersion.values()].reduce((n, l) => n + l.length, 0);
  progress.log(
    `${subgraphReferences} subgraph references -> ${schemaLogIds.size} distinct subgraph schemas`,
  );

  // each distinct subgraph schema once
  const subgraphs = createJsonLines(join(projectDir, 'subgraphs.jsonl'));
  const subgraphProgress = progress.phase('subgraph schemas', schemaLogIds.size);
  for (const batch of chunks([...schemaLogIds], SUBGRAPH_SDL_BATCH)) {
    for (const row of await fetchSubgraphSdls(pg, batch)) {
      const sdl = row.sdl;
      const anonymized =
        sdl === null
          ? null
          : safe('subgraph', row.id, () =>
              anon.subgraph({
                name: row.serviceName ?? '',
                url: row.serviceUrl ?? undefined,
                sdl,
              }),
            );
      await subgraphs.write({
        id: anon.id(row.id),
        name: row.serviceName === null ? null : anon.subgraphName(row.serviceName),
        url: row.serviceUrl === null ? null : anon.url(row.serviceUrl),
        createdAt: row.createdAt,
        sdl: await store(anonymized?.sdl ?? null),
      });
      subgraphProgress.tick();
    }
  }
  await subgraphs.close();
  subgraphProgress.end();

  const output = createJsonLines(join(projectDir, 'versions.jsonl'));
  const versionProgress = progress.phase('versions', versions.length);
  for (const batch of chunks(versions, VERSION_SDL_BATCH)) {
    const sdls = new Map(
      (
        await fetchVersionSdls(
          pg,
          batch.map(v => v.id),
        )
      ).map(r => [r.id, r]),
    );
    for (const version of batch) {
      const supergraphSdl = sdls.get(version.id)?.supergraphSdl ?? null;
      const compositeSchemaSdl = sdls.get(version.id)?.compositeSchemaSdl ?? null;
      await output.write({
        id: anon.id(version.id),
        organizationId: anon.id(version.organizationId),
        targetId: anon.id(version.targetId),
        createdAt: version.createdAt,
        isComposable: version.isComposable,
        subgraphs: (subgraphsByVersion.get(version.id) ?? []).map(s => ({
          name: s.name === null ? null : anon.subgraphName(s.name),
          schemaId: anon.id(s.schemaLogId),
        })),
        supergraphSdl: await store(
          supergraphSdl
            ? safe('supergraph', version.id, () => anon.supergraph(supergraphSdl))
            : null,
        ),
        compositeSchemaSdl: await store(
          compositeSchemaSdl
            ? safe('compositeSchema', version.id, () => anon.schema(compositeSchemaSdl))
            : null,
        ),
      });
      versionProgress.tick();
    }
  }
  await output.close();
  versionProgress.end();

  const operations = await exportOperations(ctx, projectId, projectDir, progress);

  return {
    versions: output.count,
    subgraphReferences,
    subgraphSchemas: subgraphs.count,
    sdlFiles: sdlStore.count,
    operations,
  };
}

async function exportOperations(
  ctx: Context,
  projectId: string,
  projectDir: string,
  progress: Progress,
) {
  const { anon, pg, clickhouse, safe } = ctx;
  const targetIds = await fetchTargetIds(pg, projectId);
  if (targetIds.length === 0) return 0;

  progress.log(`ranking operations across ${targetIds.length} targets`);
  const top = await fetchTopOperations(clickhouse, targetIds, ctx.days, ctx.operationsPerProject);
  const output = createJsonLines(join(projectDir, 'operations.jsonl'));
  const operationProgress = progress.phase('operations', top.length);
  for (const batch of chunks(top, OPERATION_DETAILS_BATCH)) {
    const details = new Map(
      (
        await fetchOperationDetails(
          clickhouse,
          targetIds,
          batch.map(o => o.hash),
        )
      ).map(d => [d.hash, d]),
    );
    for (const operation of batch) {
      operationProgress.tick();
      const detail = details.get(operation.hash);
      if (!detail) continue; // the body expired before the counts did
      await output.write({
        targetId: anon.id(operation.target),
        hash: anon.id(operation.hash),
        name: detail.name ? anon.name('operation', detail.name) : null,
        kind: detail.kind,
        count: operation.count,
        body: safe('operation', operation.hash, () =>
          anon.operation(detail.body, { compact: true }),
        ),
      });
    }
  }
  await output.close();
  operationProgress.end();
  return output.count;
}

/** `<out>.tar.gz` next to the export directory, with the directory as its single top-level entry. */
async function createArchive(out: string): Promise<string> {
  const dir = resolve(out);
  const archive = `${dir}.tar.gz`;
  await promisify(execFile)('tar', ['-czf', archive, '-C', dirname(dir), basename(dir)]);
  return archive;
}

async function main() {
  const options = parseOptions();
  const anon = createAnonymizer({ key: env('HIVE_ANON_KEY') });
  mkdirSync(options.out, { recursive: true });

  const pg = await createPostgres();
  const failures: Record<string, number> = {};
  const ctx: Context = {
    anon,
    pg,
    clickhouse: createClickHouse(),
    safe: createSafe(failures),
    days: options.days,
    operationsPerProject: options.operationsPerProject,
  };

  try {
    const versions = await fetchLatestVersions(pg, options.versionMaxAgeDays, options.projectIds);
    const versionsByProject = new Map<string, VersionRow[]>();
    for (const version of versions) {
      const list = versionsByProject.get(version.projectId) ?? [];
      list.push(version);
      versionsByProject.set(version.projectId, list);
    }
    console.log(
      `${versions.length} native-composition targets with a version from the last ${options.versionMaxAgeDays} days, in ${versionsByProject.size} projects`,
    );

    const totals = {
      versions: 0,
      subgraphReferences: 0,
      subgraphSchemas: 0,
      sdlFiles: 0,
      operations: 0,
    };
    const started = Date.now();
    let index = 0;
    for (const [projectId, projectVersions] of versionsByProject) {
      index++;
      const projectStarted = Date.now();
      const progress = createProgress(`[${index}/${versionsByProject.size} ${projectId}]`);
      progress.log(`${projectVersions.length} versions`);
      const result = await exportProject(
        ctx,
        projectId,
        projectVersions,
        join(options.out, 'projects', anon.id(projectId)),
        progress,
      );
      for (const key of Object.keys(totals) as Array<keyof typeof totals>) {
        totals[key] += result[key];
      }
      const elapsed = Date.now() - started;
      const remaining = (elapsed / index) * (versionsByProject.size - index);
      progress.log(
        `done in ${formatDuration(Date.now() - projectStarted)}: ${result.versions} versions, ` +
          `${result.subgraphSchemas} subgraph schemas, ${result.sdlFiles} SDL files, ` +
          `${result.operations} operations | total ${formatDuration(elapsed)}` +
          (index < versionsByProject.size ? `, ~${formatDuration(remaining)} left` : ''),
      );
    }

    const manifest = {
      generatedAt: new Date().toISOString(),
      versionMaxAgeDays: options.versionMaxAgeDays,
      operationDays: options.days,
      operationsPerProject: options.operationsPerProject,
      composition: 'native',
      projects: versionsByProject.size,
      ...totals,
      failures,
    };
    writeFileSync(join(options.out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(manifest);
  } finally {
    await pg.end();
  }

  console.log('compressing...');
  console.log(`archive: ${await createArchive(options.out)}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
