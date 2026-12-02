import { describe, expect, it } from 'vitest';
import {
  buildLegacySdlPath,
  getLegacySdlUrlExpiry,
  LegacySdlUrlSigner,
  parseLegacySdlPath,
  type LegacySdlLocation,
} from './legacy-sdl-url';

const organizationId = '0d0dd5a0-6c38-4b40-a2ba-2d6d0e9e7b4f';
const targetId = '7c1d50ab-28fe-4a4b-90e6-5b4c71ffdb53';
const projectId = '3f6a1d2e-8b7c-4e5f-9a0b-1c2d3e4f5a6b';

const locations: Array<[LegacySdlLocation, string]> = [
  [
    {
      type: 'schema-version',
      organizationId,
      targetId,
      schemaVersionId: 'c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5',
      sdl: 'composite',
    },
    `/sdl/v1/${organizationId}/${targetId}/versions/c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5/composite`,
  ],
  [
    {
      type: 'schema-version',
      organizationId,
      targetId,
      schemaVersionId: 'c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5',
      sdl: 'supergraph',
    },
    `/sdl/v1/${organizationId}/${targetId}/versions/c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5/supergraph`,
  ],
  [
    {
      type: 'schema-version',
      organizationId,
      targetId,
      schemaVersionId: 'c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5',
      sdl: 'base',
    },
    `/sdl/v1/${organizationId}/${targetId}/versions/c2a0fb3c-9f3c-4ab6-8c84-9b1a6b05c6b5/base`,
  ],
  ...(['composite', 'supergraph'] as const).map((sdl): [LegacySdlLocation, string] => [
    {
      type: 'contract-version',
      organizationId,
      targetId,
      contractVersionId: '9e1f2a3b-4c5d-4e6f-8a7b-0c1d2e3f4a5b',
      sdl,
    },
    `/sdl/v1/${organizationId}/${targetId}/contract-versions/9e1f2a3b-4c5d-4e6f-8a7b-0c1d2e3f4a5b/${sdl}`,
  ]),
  ...(['schema', 'composite', 'supergraph'] as const).map((sdl): [LegacySdlLocation, string] => [
    {
      type: 'schema-check',
      organizationId,
      targetId,
      schemaCheckId: '6b7c8d9e-0f1a-4b2c-8d3e-4f5a6b7c8d9e',
      sdl,
    },
    `/sdl/v1/${organizationId}/${targetId}/checks/6b7c8d9e-0f1a-4b2c-8d3e-4f5a6b7c8d9e/${sdl}`,
  ]),
  [
    {
      type: 'target-base-schema',
      organizationId,
      targetId,
      sha256: 'c'.repeat(64),
    },
    `/sdl/v1/${organizationId}/${targetId}/base-schema/${'c'.repeat(64)}`,
  ],
  [
    {
      type: 'schema-log',
      organizationId,
      projectId,
      schemaLogId: '5d8b6c1e-6a2f-4f0a-9d3c-2b8e1f4a7c90',
    },
    `/sdl/v1/${organizationId}/${projectId}/schema-logs/5d8b6c1e-6a2f-4f0a-9d3c-2b8e1f4a7c90`,
  ],
  [
    {
      type: 'sdl-store',
      organizationId,
      targetId,
      sdlStoreId: 'a'.repeat(64),
    },
    `/sdl/v1/${organizationId}/${targetId}/sdl-store/${'a'.repeat(64)}`,
  ],
  [
    {
      type: 'sdl-artifact',
      organizationId,
      targetId,
      digest: `hive-sdl-v1:sha256:${'b'.repeat(64)}`,
    },
    `/sdl/v1/${organizationId}/${targetId}/sdl-artifacts/hive-sdl-v1%3Asha256%3A${'b'.repeat(64)}`,
  ],
];

describe('legacy SDL paths', () => {
  it.each(locations)('builds and parses %o', (location, path) => {
    expect(buildLegacySdlPath(location)).toEqual(path);
    expect(parseLegacySdlPath(path)).toEqual(location);
  });

  it.each([
    '/sdl/v1',
    '/sdl/v1/',
    `/sdl/v1/${organizationId}`,
    `/sdl/v1/${organizationId}/${targetId}/versions/abc`,
    `/sdl/v1/${organizationId}/${targetId}/versions/abc/services`,
    `/sdl/v1/${organizationId}/${targetId}/schema-logs/abc/composite`,
    `/sdl/v1/${organizationId}/${targetId}/checks/abc`,
    `/sdl/v1/${organizationId}/${targetId}/checks/abc/baseline`,
    `/sdl/v1/${organizationId}/${targetId}/contract-versions/abc`,
    `/sdl/v1/${organizationId}/${targetId}/contract-versions/abc/base`,
    `/sdl/v1/${organizationId}/${targetId}/base-schema/abc/composite`,
    `/sdl/v1/${organizationId}//sdl-store/abc`,
    `/sdl/v1/${organizationId}/${targetId}/sdl-store/%E0%A4%A`,
    `/other/${organizationId}/${targetId}/sdl-store/abc`,
  ])('rejects %s', path => {
    expect(parseLegacySdlPath(path)).toBeNull();
  });
});

describe('getLegacySdlUrlExpiry', () => {
  it.each([
    ['2026-12-01T00:00:00.000Z', '2026-12-03T00:00:00.000Z'],
    ['2026-12-01T10:30:00.000Z', '2026-12-03T00:00:00.000Z'],
    ['2026-12-01T23:59:59.999Z', '2026-12-03T00:00:00.000Z'],
    ['2026-12-02T00:00:00.000Z', '2026-12-04T00:00:00.000Z'],
  ])('a URL created at %s expires at %s', (now, expiresAt) => {
    expect(getLegacySdlUrlExpiry(new Date(now)).toISOString()).toEqual(expiresAt);
  });
});

describe('LegacySdlUrlSigner', () => {
  const signer = new LegacySdlUrlSigner('secret', 'https://app.example.com');
  const now = new Date('2026-12-01T10:30:00Z');
  const expiresAt = new Date('2026-12-03T00:00:00Z');

  it.each(locations)('creates a URL that verifies for %o', location => {
    const url = signer.createUrl(location, now);

    expect(url.startsWith(`https://app.example.com${buildLegacySdlPath(location)}?`)).toBe(true);
    expect(signer.verify(url, now)).toEqual({ type: 'ok', location, expiresAt });
  });

  it('creates the same URL within an expiry slot', () => {
    expect(signer.createUrl(locations[0][0], new Date('2026-12-01T00:00:00Z'))).toEqual(
      signer.createUrl(locations[0][0], new Date('2026-12-01T23:59:59Z')),
    );
    expect(signer.createUrl(locations[0][0], new Date('2026-12-01T23:59:59Z'))).not.toEqual(
      signer.createUrl(locations[0][0], new Date('2026-12-02T00:00:00Z')),
    );
  });

  it('verifies the path and query of the requested URL', () => {
    const url = new URL(signer.createUrl(locations[0][0], now));

    expect(signer.verify(url.pathname + url.search, now)).toMatchObject({ type: 'ok' });
  });

  it('signs only the path of the endpoint when the base URL has a path', () => {
    const proxySigner = new LegacySdlUrlSigner('secret', 'https://storage.example.com/legacy/');
    const location = locations[0][0];
    const url = new URL(proxySigner.createUrl(location, now));

    expect(url.origin + url.pathname).toEqual(
      `https://storage.example.com/legacy${buildLegacySdlPath(location)}`,
    );
    // The proxy removes the bucket id before forwarding to the endpoint.
    const forwarded = url.pathname.slice('/legacy'.length) + url.search;
    expect(signer.verify(forwarded, now)).toEqual({ type: 'ok', location, expiresAt });
  });

  it('rejects an expired URL', () => {
    const url = signer.createUrl(locations[0][0], now);

    expect(signer.verify(url, expiresAt)).toEqual({ type: 'expired' });
  });

  it('rejects a URL with a changed path', () => {
    const url = signer.createUrl(locations[0][0], now);

    expect(signer.verify(url.replace('/composite?', '/supergraph?'), now)).toEqual({
      type: 'invalid',
    });
  });

  it('rejects a URL with a changed expiry', () => {
    const url = new URL(signer.createUrl(locations[0][0], now));
    url.searchParams.set('expires', String(Math.floor(expiresAt.getTime() / 1000) + 3600));

    expect(signer.verify(url.toString(), now)).toEqual({ type: 'invalid' });
  });

  it('rejects a URL signed with another secret', () => {
    const url = new LegacySdlUrlSigner('other secret', 'https://app.example.com').createUrl(
      locations[0][0],
      now,
    );

    expect(signer.verify(url, now)).toEqual({ type: 'invalid' });
  });

  it('rejects a URL without signature or expiry', () => {
    const url = new URL(signer.createUrl(locations[0][0], now));
    const withoutSignature = new URL(url);
    withoutSignature.searchParams.delete('signature');
    const withoutExpiry = new URL(url);
    withoutExpiry.searchParams.delete('expires');

    expect(signer.verify(withoutSignature.toString(), now)).toEqual({ type: 'invalid' });
    expect(signer.verify(withoutExpiry.toString(), now)).toEqual({ type: 'invalid' });
  });
});
