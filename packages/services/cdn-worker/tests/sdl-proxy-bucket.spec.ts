import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createBucketRequest,
  getCacheControl,
  handleBucketProxyRequest,
} from '../src/sdl-proxy/bucket';

const hash = 'a'.repeat(64);
const signature = 'f'.repeat(64);
const config = { endpoint: 'https://account.r2.cloudflarestorage.com', bucket: 'artifacts' };
const query = `?X-Amz-Date=20261201T000000Z&X-Amz-Expires=172800&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=${signature}`;

// The URLs of the tests expire at 2026-12-03T00:00:00Z.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-02T00:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createBucketRequest', () => {
  it('maps the proxy URL to the bucket URL that was signed', () => {
    const result = createBucketRequest(
      new Request(`https://bucket.example.com/sdl/org/sha256/${hash}${query}`, {
        headers: { range: 'bytes=0-10', authorization: 'Bearer secret', cookie: 'a=b' },
      }),
      config,
    );

    expect(result).toMatchObject({
      type: 'forward',
      url: `https://account.r2.cloudflarestorage.com/artifacts/sdl/org/sha256/${hash}${query}`,
    });
    if (result.type === 'forward') {
      expect(Object.fromEntries(result.headers)).toEqual({ range: 'bytes=0-10' });
    }
  });

  it('keeps the encoding of the path', () => {
    const result = createBucketRequest(
      new Request(
        `https://bucket.example.com/artifact/target/version/v/contracts/a%20b/sdl${query}`,
      ),
      { ...config, endpoint: 'https://account.r2.cloudflarestorage.com/' },
    );

    expect(result).toMatchObject({
      url: `https://account.r2.cloudflarestorage.com/artifacts/artifact/target/version/v/contracts/a%20b/sdl${query}`,
    });
  });

  it.each([
    ['POST', `https://bucket.example.com/sdl/org/sha256/${hash}${query}`, 405],
    ['PUT', `https://bucket.example.com/sdl/org/sha256/${hash}${query}`, 405],
    ['GET', `https://bucket.example.com/debug-artifacts/a${query}`, 404],
    ['GET', `https://bucket.example.com/${query}`, 404],
    ['GET', `https://bucket.example.com/sdl/org/sha256/${hash}`, 403],
    ['GET', `https://bucket.example.com/sdl/org/sha256/abc${query}`, 404],
    ['GET', `https://bucket.example.com/sdl/org/sha256/${hash}/x${query}`, 404],
    ['GET', `https://bucket.example.com/artifact/target${query}`, 404],
    ['GET', `https://bucket.example.com/artifact/target//sdl${query}`, 404],
    [
      'GET',
      `https://bucket.example.com/sdl/org/sha256/${hash}${query.replace(signature, 'abc')}`,
      403,
    ],
    ['GET', `https://bucket.example.com/sdl/org/sha256/${hash}?X-Amz-Signature=${signature}`, 403],
    [
      'GET',
      `https://bucket.example.com/sdl/org/sha256/${hash}${query.replace('X-Amz-Expires=172800', 'X-Amz-Expires=x')}`,
      403,
    ],
  ])('rejects %s %s', (method, url, status) => {
    expect(createBucketRequest(new Request(url, { method }), config)).toMatchObject({
      type: 'reject',
      status,
    });
  });

  it('rejects expired URLs without a request to the bucket', async () => {
    vi.setSystemTime(new Date('2026-12-03T00:00:00Z'));
    const fetchFn = vi.fn();

    const response = await handleBucketProxyRequest(
      new Request(`https://bucket.example.com/sdl/org/sha256/${hash}${query}`),
      config,
      fetchFn as unknown as typeof fetch,
    );

    expect(response.status).toEqual(403);
    expect(await response.text()).toEqual('URL expired.');
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('getCacheControl', () => {
  it('caches until the presigned URL expires', () => {
    expect(
      getCacheControl(
        `https://bucket.example.com/sdl/org/sha256/${hash}${query}`,
        new Date('2026-12-02T23:00:00Z'),
      ),
    ).toEqual('public, max-age=3600, s-maxage=3600, immutable');
  });

  it('does not cache expired or malformed URLs', () => {
    expect(
      getCacheControl(
        `https://bucket.example.com/sdl/org/sha256/${hash}${query}`,
        new Date('2026-12-03T00:00:00Z'),
      ),
    ).toEqual('no-store');
    expect(
      getCacheControl(
        `https://bucket.example.com/sdl/org/sha256/${hash}?X-Amz-Signature=${signature}`,
      ),
    ).toEqual('no-store');
  });
});

describe('handleBucketProxyRequest', () => {
  it('forwards the object with cache headers', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response('type Query { a: String }', {
          headers: {
            'content-type': 'text/plain',
            etag: '"abc"',
            'x-amz-request-id': 'internal',
            server: 'cloudflare',
          },
        }),
    );

    const response = await handleBucketProxyRequest(
      new Request(`https://bucket.example.com/sdl/org/sha256/${hash}${query}`),
      config,
      fetchFn as unknown as typeof fetch,
    );

    expect(fetchFn).toHaveBeenCalledWith(
      `https://account.r2.cloudflarestorage.com/artifacts/sdl/org/sha256/${hash}${query}`,
      expect.objectContaining({ method: 'GET' }),
    );
    expect(response.status).toEqual(200);
    expect(await response.text()).toEqual('type Query { a: String }');
    expect(response.headers.get('content-type')).toEqual('text/plain');
    expect(response.headers.get('etag')).toEqual('"abc"');
    expect(response.headers.get('x-amz-request-id')).toBeNull();
  });

  it('hides error details of the bucket', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response('<Error><Code>SignatureDoesNotMatch</Code></Error>', {
          status: 403,
        }),
    );

    const response = await handleBucketProxyRequest(
      new Request(`https://bucket.example.com/sdl/org/sha256/${hash}${query}`),
      config,
      fetchFn as unknown as typeof fetch,
    );

    expect(response.status).toEqual(403);
    expect(await response.text()).toEqual('Not found or URL expired.');
    expect(response.headers.get('cache-control')).toEqual('no-store');
  });

  it('responds with 502 for other bucket errors', async () => {
    const response = await handleBucketProxyRequest(
      new Request(`https://bucket.example.com/sdl/org/sha256/${hash}${query}`),
      config,
      (async () => new Response('', { status: 500 })) as unknown as typeof fetch,
    );

    expect(response.status).toEqual(502);
  });
});
