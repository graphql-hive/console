import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSdlProxyHandler } from '../src/sdl-proxy';
import { routeRequest } from '../src/sdl-proxy/route';

const hash = 'a'.repeat(64);
const signature = 'f'.repeat(64);
const legacySignature = 's'.repeat(43);
const config = {
  bucket: {
    id: 'comb',
    endpoint: 'https://account.r2.cloudflarestorage.com',
    bucketName: 'artifacts',
  },
  fallback: { id: 'amber', apiOrigin: 'https://app.example.com' },
};

const fallbackPath = `/sdl/v1/org/target/versions/version/composite?expires=1796256000&signature=${legacySignature}`;
const bucketQuery = `?X-Amz-Date=20261201T000000Z&X-Amz-Expires=172800&X-Amz-Signature=${signature}`;

// The URLs of the tests expire at 2026-12-03T00:00:00Z.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-02T00:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('routeRequest', () => {
  it('removes the bucket id from the path and keeps the encoding and query', () => {
    const route = routeRequest(
      new Request(
        'https://cdn.example.com/comb/artifact/t/version/v/contracts/a%20b/sdl?X-Amz-Signature=a%2Fb',
        { headers: { range: 'bytes=0-1' } },
      ),
      ['comb', 'amber'],
    );

    expect(route?.bucketId).toEqual('comb');
    expect(route?.request.url).toEqual(
      'https://cdn.example.com/artifact/t/version/v/contracts/a%20b/sdl?X-Amz-Signature=a%2Fb',
    );
    expect(route?.request.headers.get('range')).toEqual('bytes=0-1');
  });

  it.each([
    'https://cdn.example.com/',
    'https://cdn.example.com/comb',
    `https://cdn.example.com/other/sdl/org/sha256/${hash}`,
    'https://cdn.example.com/artifacts/v1/target/sdl',
  ])('does not route %s', url => {
    expect(routeRequest(new Request(url), ['comb', 'amber'])).toBeNull();
  });
});

describe('createSdlProxyHandler', () => {
  it('routes requests by the bucket id in the path', async () => {
    const fetchFn = vi.fn(async () => new Response('sdl'));
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch);

    await handle(new Request(`https://cdn.example.com/amber${fallbackPath}`));
    await handle(new Request(`https://cdn.example.com/comb/sdl/org/sha256/${hash}${bucketQuery}`));

    expect(fetchFn.mock.calls.map(([url]) => url)).toEqual([
      `https://app.example.com${fallbackPath}`,
      `https://account.r2.cloudflarestorage.com/artifacts/sdl/org/sha256/${hash}${bucketQuery}`,
    ]);
  });

  it.each([
    'https://cdn.example.com/artifacts/v1/target/sdl',
    'https://cdn.example.com/00000000-0000-0000-0000-000000000000/sdl',
    'https://cdn.example.com/_health',
  ])('leaves %s to the other CDN handlers', async url => {
    const fetchFn = vi.fn();
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch);

    expect(await handle(new Request(url))).toBeUndefined();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each(['artifacts', '_health', '00000000-0000-0000-0000-000000000000', 'a/b', ''])(
    'rejects the bucket id %o',
    id => {
      expect(() =>
        createSdlProxyHandler({ ...config, bucket: { ...config.bucket, id } }),
      ).toThrow();
    },
  );

  it('rejects the same id for both buckets', () => {
    expect(() =>
      createSdlProxyHandler({ ...config, fallback: { ...config.fallback, id: 'comb' } }),
    ).toThrow();
  });
});
