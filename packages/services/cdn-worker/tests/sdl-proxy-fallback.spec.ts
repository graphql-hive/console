import { describe, expect, it, vi } from 'vitest';
import { createFallbackRequest, handleFallbackProxyRequest } from '../src/sdl-proxy/fallback';

const config = { apiOrigin: 'https://app.example.com' };
const path = '/sdl/v1/org/target/versions/version/composite?expires=1764720000&signature=abc';

describe('createFallbackRequest', () => {
  it('forwards the signed path and query to the API', () => {
    expect(createFallbackRequest(new Request(`https://sdl.example.com${path}`), config)).toEqual({
      type: 'forward',
      url: `https://app.example.com${path}`,
    });
  });

  it.each([
    ['POST', `https://sdl.example.com${path}`, 405],
    ['GET', 'https://sdl.example.com/graphql?expires=1&signature=abc', 404],
    ['GET', 'https://sdl.example.com/sdl/v1/org/target/sdl-store/abc', 403],
    ['GET', 'https://sdl.example.com/sdl/v1/org/target/sdl-store/abc?signature=abc', 403],
  ])('rejects %s %s', (method, url, status) => {
    expect(createFallbackRequest(new Request(url, { method }), config)).toMatchObject({
      type: 'reject',
      status,
    });
  });
});

describe('handleFallbackProxyRequest', () => {
  it('passes on the SDL and its cache headers', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response('type Query { a: String }', {
          headers: {
            'content-type': 'text/plain; charset=utf-8',
            'cache-control': 'public, max-age=3600, s-maxage=3600, immutable',
            'set-cookie': 'a=b',
          },
        }),
    );

    const response = await handleFallbackProxyRequest(
      new Request(`https://sdl.example.com${path}`, { headers: { cookie: 'session=secret' } }),
      config,
      fetchFn as unknown as typeof fetch,
    );

    expect(fetchFn).toHaveBeenCalledWith(`https://app.example.com${path}`, { method: 'GET' });
    expect(await response.text()).toEqual('type Query { a: String }');
    expect(response.headers.get('cache-control')).toEqual(
      'public, max-age=3600, s-maxage=3600, immutable',
    );
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('passes on rejections of the API without caching them', async () => {
    const response = await handleFallbackProxyRequest(
      new Request(`https://sdl.example.com${path}`),
      config,
      (async () => new Response('URL expired.', { status: 403 })) as unknown as typeof fetch,
    );

    expect(response.status).toEqual(403);
    expect(await response.text()).toEqual('URL expired.');
    expect(response.headers.get('cache-control')).toEqual('no-store');
  });

  it('hides server errors of the API', async () => {
    const response = await handleFallbackProxyRequest(
      new Request(`https://sdl.example.com${path}`),
      config,
      (async () => new Response('stack trace', { status: 500 })) as unknown as typeof fetch,
    );

    expect(response.status).toEqual(502);
    expect(await response.text()).toEqual('Bad gateway.');
  });
});
