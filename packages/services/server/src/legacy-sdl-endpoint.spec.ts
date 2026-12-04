import fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LEGACY_SDL_PATH_PREFIX,
  LegacySdlUrlSigner,
  type LegacySdlLocation,
} from '@hive/api/modules/schema/lib/legacy-sdl-url';
import { createLegacySdlEndpointPlugin } from './legacy-sdl-endpoint';

const location: LegacySdlLocation = {
  type: 'schema-version',
  organizationId: '0d0dd5a0-6c38-4b40-a2ba-2d6d0e9e7b4f',
  targetId: '7c1d50ab-28fe-4a4b-90e6-5b4c71ffdb53',
  schemaVersionId: 'c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5',
  sdl: 'composite',
};

const sdl = /* GraphQL */ `
  type Query {
    hello: String
  }
`;

const signer = new LegacySdlUrlSigner('secret', 'https://app.example.com');

async function createServer(read: (location: LegacySdlLocation) => Promise<string | null>) {
  const server = fastify();
  await server.register(createLegacySdlEndpointPlugin({ signer, reader: { read } }), {
    prefix: LEGACY_SDL_PATH_PREFIX,
  });
  return server;
}

function signedPath(createdAt: Date) {
  const url = new URL(signer.createUrl(location, createdAt));
  return url.pathname + url.search;
}

describe('legacy SDL endpoint', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('serves the SDL of a signed URL', async () => {
    // The URL created on December 1st expires at the end of December 2nd.
    vi.useFakeTimers({ now: new Date('2026-12-02T23:00:00Z'), toFake: ['Date'] });
    const read = vi.fn(async () => sdl);
    const server = await createServer(read);

    const response = await server.inject({
      method: 'GET',
      url: signedPath(new Date('2026-12-01T10:30:00Z')),
    });

    expect(response.statusCode).toEqual(200);
    expect(response.body).toEqual(sdl);
    expect(response.headers['content-type']).toEqual('text/plain; charset=utf-8');
    expect(response.headers['cache-control']).toEqual(
      'public, max-age=3600, s-maxage=3600, immutable',
    );
    expect(read).toHaveBeenCalledWith(location);
  });

  it('rejects an invalid signature without reading the SDL', async () => {
    const read = vi.fn(async () => sdl);
    const server = await createServer(read);
    const path = signedPath(new Date()).replace('/composite?', '/supergraph?');

    const response = await server.inject({ method: 'GET', url: path });

    expect(response.statusCode).toEqual(403);
    expect(response.body).toEqual('Invalid signature.');
    expect(read).not.toHaveBeenCalled();
  });

  it('rejects an expired URL without reading the SDL', async () => {
    const read = vi.fn(async () => sdl);
    const server = await createServer(read);

    const response = await server.inject({
      method: 'GET',
      url: signedPath(new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)),
    });

    expect(response.statusCode).toEqual(403);
    expect(response.body).toEqual('URL expired.');
    expect(read).not.toHaveBeenCalled();
  });

  it('responds with 404 if the record has no SDL', async () => {
    const server = await createServer(async () => null);

    const response = await server.inject({ method: 'GET', url: signedPath(new Date()) });

    expect(response.statusCode).toEqual(404);
  });
});
