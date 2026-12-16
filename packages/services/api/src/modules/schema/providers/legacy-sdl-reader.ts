import { Injectable, Scope } from 'graphql-modules';
import { z } from 'zod';
import { PostgresDatabasePool, psql, type TaggedTemplateLiteralInvocation } from '@hive/postgres';
import { traceFn } from '@hive/service-common';
import { sdlSha256 } from '@hive/storage';
import { isUUID } from '../../../shared/is-uuid';
import type { LegacySdlLocation } from '../lib/legacy-sdl-url';

const SdlRowModel = z.object({ sdl: z.string().nullable() });

/**
 * Reads the SDLs served by the legacy SDL endpoint from Postgres.
 *
 * The location comes from a signed URL, so access was checked when the URL was created.
 * Records that belong to an organization and target are still only returned if they match the location.
 */
@Injectable({ scope: Scope.Singleton, global: true })
export class LegacySdlReader {
  constructor(private pool: PostgresDatabasePool) {}

  /** Returns `null` if the record does not exist or has no SDL. */
  @traceFn('LegacySdlReader.read', {
    initAttributes: location => ({
      'hive.organization.id': location.organizationId,
      ...(location.type === 'schema-log'
        ? { 'hive.project.id': location.projectId }
        : { 'hive.target.id': location.targetId }),
      'hive.sdl.location.type': location.type,
    }),
  })
  async read(location: LegacySdlLocation): Promise<string | null> {
    if (
      !isUUID(location.organizationId) ||
      !isUUID(location.type === 'schema-log' ? location.projectId : location.targetId)
    ) {
      return null;
    }

    switch (location.type) {
      case 'schema-version': {
        if (!isUUID(location.schemaVersionId)) {
          return null;
        }
        const column = {
          composite: psql`"schema_versions"."composite_schema_sdl"`,
          supergraph: psql`"schema_versions"."supergraph_sdl"`,
          base: psql`"schema_versions"."base_schema"`,
        }[location.sdl];
        return this.maybeSdl(psql`/* readLegacySchemaVersionSdl */
          SELECT
            ${column} AS "sdl"
          FROM
            "schema_versions"
            INNER JOIN "targets" ON "targets"."id" = "schema_versions"."target_id"
            INNER JOIN "projects" ON "projects"."id" = "targets"."project_id"
          WHERE
            "schema_versions"."id" = ${location.schemaVersionId}
            AND "schema_versions"."target_id" = ${location.targetId}
            AND "projects"."org_id" = ${location.organizationId}
        `);
      }
      case 'contract-version': {
        if (!isUUID(location.contractVersionId)) {
          return null;
        }
        const column = {
          composite: psql`"contract_versions"."composite_schema_sdl"`,
          supergraph: psql`"contract_versions"."supergraph_sdl"`,
        }[location.sdl];
        return this.maybeSdl(psql`/* readLegacyContractVersionSdl */
          SELECT
            ${column} AS "sdl"
          FROM
            "contract_versions"
            INNER JOIN "schema_versions" ON "schema_versions"."id" = "contract_versions"."schema_version_id"
            INNER JOIN "targets" ON "targets"."id" = "schema_versions"."target_id"
            INNER JOIN "projects" ON "projects"."id" = "targets"."project_id"
          WHERE
            "contract_versions"."id" = ${location.contractVersionId}
            AND "schema_versions"."target_id" = ${location.targetId}
            AND "projects"."org_id" = ${location.organizationId}
        `);
      }
      case 'schema-check': {
        if (!isUUID(location.schemaCheckId)) {
          return null;
        }
        // Checks created before SDLs were deduplicated store them inline, later ones in "sdl_store".
        const [inlineColumn, sdlStoreIdColumn] = {
          schema: [psql`"schema_checks"."schema_sdl"`, psql`"schema_checks"."schema_sdl_store_id"`],
          composite: [
            psql`"schema_checks"."composite_schema_sdl"`,
            psql`"schema_checks"."composite_schema_sdl_store_id"`,
          ],
          supergraph: [
            psql`"schema_checks"."supergraph_sdl"`,
            psql`"schema_checks"."supergraph_sdl_store_id"`,
          ],
        }[location.sdl];
        return this.maybeSdl(psql`/* readLegacySchemaCheckSdl */
          SELECT
            COALESCE(${inlineColumn}, "sdl_store"."sdl") AS "sdl"
          FROM
            "schema_checks"
            INNER JOIN "targets" ON "targets"."id" = "schema_checks"."target_id"
            INNER JOIN "projects" ON "projects"."id" = "targets"."project_id"
            LEFT JOIN "sdl_store" ON "sdl_store"."id" = ${sdlStoreIdColumn}
          WHERE
            "schema_checks"."id" = ${location.schemaCheckId}
            AND "schema_checks"."target_id" = ${location.targetId}
            AND "projects"."org_id" = ${location.organizationId}
        `);
      }
      case 'target-base-schema': {
        const sdl = await this.maybeSdl(psql`/* readLegacyTargetBaseSchema */
          SELECT
            "targets"."base_schema" AS "sdl"
          FROM
            "targets"
            INNER JOIN "projects" ON "projects"."id" = "targets"."project_id"
          WHERE
            "targets"."id" = ${location.targetId}
            AND "projects"."org_id" = ${location.organizationId}
        `);
        // The base schema is changed in place, a URL only serves the SDL it was created for.
        return sdl !== null && sdlSha256(sdl) === location.sha256 ? sdl : null;
      }
      case 'schema-log': {
        if (!isUUID(location.schemaLogId)) {
          return null;
        }
        return this.maybeSdl(psql`/* readLegacySchemaLogSdl */
          SELECT
            "schema_log"."sdl"
          FROM
            "schema_log"
            INNER JOIN "projects" ON "projects"."id" = "schema_log"."project_id"
          WHERE
            "schema_log"."id" = ${location.schemaLogId}
            AND "schema_log"."action" = 'PUSH'
            AND "schema_log"."project_id" = ${location.projectId}
            AND "projects"."org_id" = ${location.organizationId}
        `);
      }
      case 'sdl-store':
        // SDLs are shared across organizations, the signature is the only access check.
        return this.maybeSdl(psql`/* readLegacySdlStoreSdl */
          SELECT "sdl" FROM "sdl_store" WHERE "id" = ${location.sdlStoreId}
        `);
      case 'sdl-artifact':
        // SDLs are shared across organizations, the signature is the only access check.
        return this.maybeSdl(psql`/* readLegacySdlArtifactSdl */
          SELECT "sdl" FROM "sdl_artifacts" WHERE "digest" = ${location.digest}
        `);
    }
  }

  private async maybeSdl(query: TaggedTemplateLiteralInvocation) {
    const row = await this.pool.maybeOne(query);
    return row === null ? null : SdlRowModel.parse(row).sdl;
  }
}
