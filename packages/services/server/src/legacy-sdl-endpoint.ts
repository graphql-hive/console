import type { FastifyPluginAsync } from 'fastify';
import type { Registry } from '@hive/api';
import { LegacySdlUrlSigner } from '@hive/api/modules/schema/lib/legacy-sdl-url';
import { LegacySdlReader } from '@hive/api/modules/schema/providers/legacy-sdl-reader';

/**
 * Serves SDLs that are only stored in Postgres, via signed URLs created by `LegacySdlUrlSigner`.
 * Register with the `LEGACY_SDL_PATH_PREFIX` prefix.
 */
export const createLegacySdlEndpointPlugin =
  (args: {
    signer: Pick<LegacySdlUrlSigner, 'verify'>;
    reader: Pick<LegacySdlReader, 'read'>;
  }): FastifyPluginAsync =>
  async server => {
    server.get('/*', async (req, reply) => {
      const verification = args.signer.verify(req.url);

      if (verification.type === 'invalid') {
        return reply.status(403).type('text/plain').send('Invalid signature.');
      }

      if (verification.type === 'expired') {
        return reply.status(403).type('text/plain').send('URL expired.');
      }

      const sdl = await args.reader.read(verification.location);

      if (sdl === null) {
        return reply.status(404).type('text/plain').send('Not found.');
      }

      // The SDL behind a URL never changes, it can be cached until the URL expires.
      // Shared caches only serve it to clients that request the same signed URL.
      const maxAgeSeconds = Math.max(
        0,
        Math.floor((verification.expiresAt.getTime() - Date.now()) / 1000),
      );

      return reply
        .status(200)
        .type('text/plain; charset=utf-8')
        .header(
          'cache-control',
          `public, max-age=${maxAgeSeconds}, s-maxage=${maxAgeSeconds}, immutable`,
        )
        .send(sdl);
    });
  };

export function createLegacySdlEndpointPluginFromRegistry(injector: Registry['injector']) {
  return createLegacySdlEndpointPlugin({
    signer: injector.get(LegacySdlUrlSigner),
    reader: injector.get(LegacySdlReader),
  });
}
