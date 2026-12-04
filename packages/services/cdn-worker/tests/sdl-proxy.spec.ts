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

describe('createSdlProxyHandler with a cache', () => {
  const bucketUrl = `https://cdn.example.com/comb/sdl/org/sha256/${hash}${bucketQuery}`;

  function createCache() {
    const entries = new Map<string, Response>();
    return {
      entries,
      cache: {
        match: vi.fn(async (request: Request) => entries.get(request.url)?.clone()),
        put: vi.fn((request: Request, response: Response) => {
          entries.set(request.url, response);
        }),
      },
    };
  }

  it('serves repeated downloads of a URL from the cache', async () => {
    const fetchFn = vi.fn(async () => new Response('type Query { a: String }'));
    const { cache } = createCache();
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch, cache);

    const first = await handle(new Request(bucketUrl));
    const second = await handle(new Request(bucketUrl));

    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(await first?.text()).toEqual('type Query { a: String }');
    expect(await second?.text()).toEqual('type Query { a: String }');
    expect(cache.put).toHaveBeenCalledWith(
      expect.objectContaining({ url: bucketUrl }),
      expect.anything(),
    );
  });

  it('keys the cache by the full signed URL', async () => {
    const fetchFn = vi.fn(async () => new Response('sdl'));
    const { cache } = createCache();
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch, cache);

    await handle(new Request(bucketUrl));
    await handle(new Request(bucketUrl.replace(signature, 'e'.repeat(64))));

    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('caches responses of the legacy SDL endpoint with a lifetime', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response('sdl', {
          headers: { 'cache-control': 'public, max-age=3600, s-maxage=3600' },
        }),
    );
    const { cache } = createCache();
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch, cache);

    await handle(new Request(`https://cdn.example.com/amber${fallbackPath}`));
    await handle(new Request(`https://cdn.example.com/amber${fallbackPath}`));

    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a rejection of the bucket', bucketUrl, () => new Response('', { status: 403 })],
    [
      'a rejection of the API',
      `https://cdn.example.com/amber${fallbackPath}`,
      () => new Response('URL expired.', { status: 403 }),
    ],
    [
      'a response of the API without a lifetime',
      `https://cdn.example.com/amber${fallbackPath}`,
      () => new Response('sdl'),
    ],
  ])('does not cache %s', async (_, url, createResponse) => {
    const { cache } = createCache();
    const handle = createSdlProxyHandler(
      config,
      (async () => createResponse()) as unknown as typeof fetch,
      cache,
    );

    await handle(new Request(url));

    expect(cache.match).toHaveBeenCalledTimes(1);
    expect(cache.put).not.toHaveBeenCalled();
  });

  it.each([
    ['HEAD', {}],
    ['GET', { range: 'bytes=0-10' }],
    ['GET', { 'if-none-match': '"abc"' }],
  ])('bypasses the cache for %s with %o', async (method, headers) => {
    const fetchFn = vi.fn(async () => new Response(method === 'HEAD' ? null : 'sdl'));
    const { cache } = createCache();
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch, cache);

    await handle(new Request(bucketUrl, { method, headers }));

    expect(cache.match).not.toHaveBeenCalled();
    expect(cache.put).not.toHaveBeenCalled();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('forwards the request when the cache fails', async () => {
    const fetchFn = vi.fn(async () => new Response('sdl'));
    const handle = createSdlProxyHandler(config, fetchFn as unknown as typeof fetch, {
      match: async () => {
        throw new Error('cache unavailable');
      },
      put: () => {},
    });

    const response = await handle(new Request(bucketUrl));

    expect(await response?.text()).toEqual('sdl');
  });
});
