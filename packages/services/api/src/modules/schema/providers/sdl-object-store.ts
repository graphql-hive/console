import { Injectable, Scope } from 'graphql-modules';
import { setErrorSource, traceFn } from '@hive/service-common';
import { sdlSha256 } from '@hive/storage';
import { Logger } from '../../shared/providers/logger';
import { S3Writer } from '../../shared/providers/s3-writer';
import { SdlObjectWriteCache } from './sdl-object-write-cache';

/**
 * SDLs are grouped per organization, so all SDLs of an organization can be deleted by deleting the prefix.
 */
export function buildSdlObjectKey(args: { organizationId: string; sha256: string }) {
  return `sdl/${args.organizationId}/sha256/${args.sha256}`;
}

/**
 * Stores SDLs in S3, deduplicated by their contents (see `sdlSha256`) within an organization.
 *
 * The SDL is still stored inline in Postgres as well; S3 holds a second, content-addressed copy.
 * A row may only reference an SDL hash after `put` resolved, so every stored hash has its S3 object.
 *
 * SDLs are written to every S3 destination (the primary bucket and the mirror), like CDN artifacts,
 * so readers can fall back to the mirror.
 */
@Injectable({ scope: Scope.Singleton, global: true })
export class SdlObjectStore {
  private logger: Logger;

  constructor(
    private s3: S3Writer,
    private writeCache: SdlObjectWriteCache,
    logger: Logger,
  ) {
    this.logger = logger.child({ source: 'SdlObjectStore' });
  }

  /**
   * Write the SDL to every S3 destination and return its SHA-256.
   * Throws if any destination does not accept the write.
   */
  @traceFn('SdlObjectStore.put', {
    initAttributes: (organizationId: string, _sdl: string) => ({
      'hive.organization.id': organizationId,
    }),
    resultAttributes: sha256 => ({ 'hive.sdl.sha256': sha256 }),
  })
  async put(organizationId: string, sdl: string): Promise<string> {
    const sha256 = sdlSha256(sdl);
    const key = buildSdlObjectKey({ organizationId, sha256 });

    // Skip objects written recently, see `SdlObjectWriteCache`.
    if (await this.writeCache.wasWritten(key)) {
      return sha256;
    }

    // The key is derived from the contents, so overwriting an existing object is a no-op.
    const results = await this.s3.writeConcurrently(key, 'sdl_object', {
      headers: {
        'content-type': 'text/plain; charset=utf-8',
      },
      body: sdl,
    });

    for (const result of results) {
      if (result.statusCode !== 200) {
        this.logger.error(
          'Failed to write SDL object (key=%s, statusCode=%s)',
          key,
          result.statusCode,
        );
        throw setErrorSource(
          new Error(
            `Unexpected status code ${result.statusCode} when writing SDL object (key=${key})`,
          ),
          `s3 ${new URL(result.url).origin}`,
        );
      }
    }

    await this.writeCache.markWritten(key);

    return sha256;
  }

  /** Like `put`, but passes `null` through. */
  async putNullable(organizationId: string, sdl: string | null): Promise<string | null> {
    return sdl === null ? null : await this.put(organizationId, sdl);
  }

  /**
   * Write several SDLs to S3, each distinct SDL only once.
   * Throws if any write fails.
   */
  async putMany(organizationId: string, sdls: Iterable<string | null | undefined>): Promise<void> {
    const distinct = new Set<string>();
    for (const sdl of sdls) {
      if (typeof sdl === 'string') {
        distinct.add(sdl);
      }
    }
    await Promise.all(Array.from(distinct, sdl => this.put(organizationId, sdl)));
  }
}
