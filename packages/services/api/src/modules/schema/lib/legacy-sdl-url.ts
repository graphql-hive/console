import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto';

/**
 * Signed URLs for serving SDLs straight from Postgres.
 *
 * SDLs written since the dual write to S3 are served from S3 (`sdl/<organization id>/sha256/<hash>`).
 * Older records only store their SDL in Postgres. The legacy SDL endpoint serves those, so every
 * record can expose an SDL URL, regardless of where its SDL is stored.
 *
 * Like presigned S3 URLs, the URLs carry their own authorization: whoever builds the URL is
 * responsible for checking access to the record, the endpoint only verifies the signature and expiry.
 */

export const LEGACY_SDL_PATH_PREFIX = '/sdl/v1';

/**
 * URLs are created for fixed 24 hour slots (starting at midnight UTC), so all URLs created for an SDL
 * within the same slot are identical. This lets shared caches (keyed by the full URL) serve the same URL
 * to every client of that slot.
 */
export const LEGACY_SDL_URL_SLOT_MS = 24 * 60 * 60 * 1000;

/**
 * The expiry of a URL created at `now`: the end of the slot after the current one,
 * so a URL is valid for at least one slot (24 hours) and at most two (48 hours).
 */
export function getLegacySdlUrlExpiry(now: Date): Date {
  const slotStart = Math.floor(now.getTime() / LEGACY_SDL_URL_SLOT_MS) * LEGACY_SDL_URL_SLOT_MS;
  return new Date(slotStart + 2 * LEGACY_SDL_URL_SLOT_MS);
}

export type LegacySdlLocation =
  | {
      /** The composite schema, supergraph or base schema of a schema version (including contract versions). */
      type: 'schema-version';
      organizationId: string;
      targetId: string;
      schemaVersionId: string;
      sdl: (typeof SCHEMA_VERSION_SDLS)[number];
    }
  | {
      /** The composite schema or supergraph of a contract version stored in the legacy "contract_versions" table. */
      type: 'contract-version';
      organizationId: string;
      targetId: string;
      contractVersionId: string;
      sdl: (typeof CONTRACT_VERSION_SDLS)[number];
    }
  | {
      /**
       * An SDL of a schema check, stored inline (checks created before SDLs were deduplicated)
       * or in "sdl_store".
       */
      type: 'schema-check';
      organizationId: string;
      targetId: string;
      schemaCheckId: string;
      sdl: (typeof SCHEMA_CHECK_SDLS)[number];
    }
  | {
      /**
       * The base schema of a target. It is changed in place, so the location includes the SHA-256
       * of the SDL (see `sdlSha256`), and the SDL is only served while it still matches.
       */
      type: 'target-base-schema';
      organizationId: string;
      targetId: string;
      sha256: string;
    }
  | {
      /** The SDL of a subgraph (or of a single schema) pushed to a project. Schema logs belong to a project, not a target. */
      type: 'schema-log';
      organizationId: string;
      projectId: string;
      schemaLogId: string;
    }
  | {
      /** An SDL referenced by a schema check or contract check. */
      type: 'sdl-store';
      organizationId: string;
      targetId: string;
      sdlStoreId: string;
    }
  | {
      /** The SDL of a schema revision. */
      type: 'sdl-artifact';
      organizationId: string;
      targetId: string;
      digest: string;
    };

const SCHEMA_VERSION_SDLS = ['composite', 'supergraph', 'base'] as const;
const CONTRACT_VERSION_SDLS = ['composite', 'supergraph'] as const;
const SCHEMA_CHECK_SDLS = ['schema', 'composite', 'supergraph'] as const;

function findValue<const T extends string>(values: ReadonlyArray<T>, value: string | undefined) {
  return values.find(candidate => candidate === value) ?? null;
}

export function buildLegacySdlPath(location: LegacySdlLocation): string {
  const segments: Array<string> = [
    location.organizationId,
    location.type === 'schema-log' ? location.projectId : location.targetId,
  ];

  switch (location.type) {
    case 'schema-version':
      segments.push('versions', location.schemaVersionId, location.sdl);
      break;
    case 'contract-version':
      segments.push('contract-versions', location.contractVersionId, location.sdl);
      break;
    case 'schema-check':
      segments.push('checks', location.schemaCheckId, location.sdl);
      break;
    case 'target-base-schema':
      segments.push('base-schema', location.sha256);
      break;
    case 'schema-log':
      segments.push('schema-logs', location.schemaLogId);
      break;
    case 'sdl-store':
      segments.push('sdl-store', location.sdlStoreId);
      break;
    case 'sdl-artifact':
      segments.push('sdl-artifacts', location.digest);
      break;
  }

  return LEGACY_SDL_PATH_PREFIX + '/' + segments.map(encodeURIComponent).join('/');
}

/** Returns `null` for paths that do not point to an SDL. */
export function parseLegacySdlPath(pathname: string): LegacySdlLocation | null {
  if (!pathname.startsWith(LEGACY_SDL_PATH_PREFIX + '/')) {
    return null;
  }

  let segments: Array<string>;
  try {
    segments = pathname
      .slice(LEGACY_SDL_PATH_PREFIX.length + 1)
      .split('/')
      .map(decodeURIComponent);
  } catch {
    return null;
  }

  if (segments.some(segment => segment === '')) {
    return null;
  }

  // The second segment is the project for schema logs and the target for everything else.
  const [organizationId, targetId, type, id, sdl, ...rest] = segments;

  if (!organizationId || !targetId || !id || rest.length) {
    return null;
  }

  switch (type) {
    case 'versions': {
      const schemaVersionSdl = findValue(SCHEMA_VERSION_SDLS, sdl);
      if (!schemaVersionSdl) {
        return null;
      }
      return {
        type: 'schema-version',
        organizationId,
        targetId,
        schemaVersionId: id,
        sdl: schemaVersionSdl,
      };
    }
    case 'contract-versions': {
      const contractVersionSdl = findValue(CONTRACT_VERSION_SDLS, sdl);
      if (!contractVersionSdl) {
        return null;
      }
      return {
        type: 'contract-version',
        organizationId,
        targetId,
        contractVersionId: id,
        sdl: contractVersionSdl,
      };
    }
    case 'checks': {
      const schemaCheckSdl = findValue(SCHEMA_CHECK_SDLS, sdl);
      if (!schemaCheckSdl) {
        return null;
      }
      return {
        type: 'schema-check',
        organizationId,
        targetId,
        schemaCheckId: id,
        sdl: schemaCheckSdl,
      };
    }
    case 'base-schema':
      return sdl === undefined
        ? { type: 'target-base-schema', organizationId, targetId, sha256: id }
        : null;
    case 'schema-logs':
      return sdl === undefined
        ? { type: 'schema-log', organizationId, projectId: targetId, schemaLogId: id }
        : null;
    case 'sdl-store':
      return sdl === undefined
        ? { type: 'sdl-store', organizationId, targetId, sdlStoreId: id }
        : null;
    case 'sdl-artifacts':
      return sdl === undefined
        ? { type: 'sdl-artifact', organizationId, targetId, digest: id }
        : null;
    default:
      return null;
  }
}

export type LegacySdlUrlVerification =
  | { type: 'ok'; location: LegacySdlLocation; expiresAt: Date }
  | { type: 'invalid' }
  | { type: 'expired' };

export class LegacySdlUrlSigner {
  private key: Buffer;

  /**
   * @param secret The key is derived from it, so an existing secret (e.g. `ENCRYPTION_SECRET`) can be used.
   * @param publicBaseUrl The URL the legacy SDL endpoint is reachable at: the API's origin,
   * or the bucket proxy's URL of the fallback (`<origin>/<bucket id>`), which removes the bucket id before forwarding to the API.
   */
  constructor(
    secret: string,
    private publicBaseUrl: string,
  ) {
    this.key = Buffer.from(hkdfSync('sha256', secret, '', 'hive:legacy-sdl-url:v1', 32));
  }

  createUrl(location: LegacySdlLocation, now = new Date()): string {
    // Only the path the endpoint receives is signed, without the path of the base URL.
    const path = new URL(buildLegacySdlPath(location), 'http://localhost').pathname;
    const expires = String(Math.floor(getLegacySdlUrlExpiry(now).getTime() / 1000));
    const url = new URL(this.publicBaseUrl.replace(/\/+$/, '') + path);
    url.searchParams.set('expires', expires);
    url.searchParams.set('signature', this.sign(path, expires));
    return url.toString();
  }

  /** @param url The requested URL, only its path and query are used. */
  verify(url: string, now = new Date()): LegacySdlUrlVerification {
    const parsedUrl = new URL(url, 'http://localhost');
    const expires = parsedUrl.searchParams.get('expires');
    const signature = parsedUrl.searchParams.get('signature');

    if (!expires || !signature || !/^\d+$/.test(expires)) {
      return { type: 'invalid' };
    }

    const expected = Buffer.from(this.sign(parsedUrl.pathname, expires));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return { type: 'invalid' };
    }

    const location = parseLegacySdlPath(parsedUrl.pathname);
    if (!location) {
      return { type: 'invalid' };
    }

    const expiresAt = new Date(Number(expires) * 1000);
    if (expiresAt.getTime() <= now.getTime()) {
      return { type: 'expired' };
    }

    return { type: 'ok', location, expiresAt };
  }

  private sign(pathname: string, expires: string) {
    return createHmac('sha256', this.key)
      .update(pathname)
      .update('\n')
      .update(expires)
      .digest('base64url');
  }
}
