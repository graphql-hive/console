import { type MigrationExecutor } from '../pg-migrator';

/**
 * The SHA-256 (hex) of the SDL stored inline in the same row.
 * The SDL is also stored in S3 under `sdl/<organization id>/sha256/<hash>`; a non-null hash guarantees the object exists.
 * Rows written before this change keep a NULL hash and are only stored in Postgres.
 */
export default {
  name: '2026.11.30T00-00-00.sdl-sha256.ts',
  run: ({ psql }) => psql`
    ALTER TABLE "schema_log"
      ADD COLUMN IF NOT EXISTS "sdl_sha256" text
    ;

    ALTER TABLE "schema_versions"
      ADD COLUMN IF NOT EXISTS "composite_schema_sdl_sha256" text
      , ADD COLUMN IF NOT EXISTS "supergraph_sdl_sha256" text
      , ADD COLUMN IF NOT EXISTS "base_schema_sha256" text
    ;

    /*
     * The base schema of a target is changed in place, the hash identifies its current SDL.
     */
    ALTER TABLE "targets"
      ADD COLUMN IF NOT EXISTS "base_schema_sha256" text
    ;

    /*
     * The "*_sdl_store_id" columns are the SHA-256 of the SDLs (see "sdlSha256"),
     * but checks created before this change reference SDLs without S3 objects (and older ids hash the sorted SDL).
     * Contract checks are created together with their schema check, so the flag applies to them as well.
     */
    ALTER TABLE "schema_checks"
      ADD COLUMN IF NOT EXISTS "sdls_in_object_storage" boolean NOT NULL DEFAULT false
    ;

    /*
     * The digest contains the content hash as well, but rows written before this change have no S3 object.
     */
    ALTER TABLE "sdl_artifacts"
      ADD COLUMN IF NOT EXISTS "sdl_sha256" text
    ;
  `,
} satisfies MigrationExecutor;
