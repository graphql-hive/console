/**
 * Proxies signed URLs of the legacy SDL endpoint (`/sdl/v1`) to the API, which serves SDLs that are
 * only stored in Postgres, so SDL downloads do not expose the API's origin.
 *
 * The signature only covers the path and the expiry (see `LegacySdlUrlSigner`), not the host,
 * so the request is forwarded with the same path and query and the API verifies the signature.
 */

export type FallbackProxyConfig = {
  /** The origin of the API that serves the legacy SDL endpoint, e.g. `https://app.graphql-hive.com`. */
  apiOrigin: string;
};

const LEGACY_SDL_PATH_PREFIX = '/sdl/v1/';

/**
 * The types of locations of the legacy SDL endpoint, and whether their path ends with the name of the SDL
 * (`<organization id>/<target id>/<type>/<id>[/<sdl>]`). Mirrors `parseLegacySdlPath` of the API, which stays
 * the authority: this only rejects paths that can never be valid without a request to the API.
 */
const LOCATION_TYPES: Record<string, ReadonlyArray<string> | null> = {
  versions: ['composite', 'supergraph', 'base'],
  'contract-versions': ['composite', 'supergraph'],
  checks: ['schema', 'composite', 'supergraph'],
  'base-schema': null,
  'schema-logs': null,
  'sdl-store': null,
  'sdl-artifacts': null,
};

/** Signatures are base64url encoded SHA-256 HMACs. */
const SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function isLegacySdlPath(pathname: string) {
  const segments = pathname.slice(LEGACY_SDL_PATH_PREFIX.length).split('/');
  const [organizationId, targetId, type, id, sdl, ...rest] = segments;

  if (!organizationId || !targetId || !id || rest.length || !Object.hasOwn(LOCATION_TYPES, type)) {
    return false;
  }

  const sdls = LOCATION_TYPES[type];
  return sdls === null ? sdl === undefined : sdl !== undefined && sdls.includes(sdl);
}

const FORWARDED_RESPONSE_HEADERS = ['content-type', 'content-length', 'cache-control'];

export type FallbackProxyResult =
  | { type: 'forward'; url: string }
  | { type: 'reject'; status: number; message: string };

export function createFallbackRequest(
  request: Request,
  config: FallbackProxyConfig,
  now = new Date(),
): FallbackProxyResult {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return { type: 'reject', status: 405, message: 'Method not allowed.' };
  }

  const url = new URL(request.url);

  if (!url.pathname.startsWith(LEGACY_SDL_PATH_PREFIX) || !isLegacySdlPath(url.pathname)) {
    return { type: 'reject', status: 404, message: 'Not found.' };
  }

  const expires = url.searchParams.get('expires');

  if (
    !SIGNATURE_PATTERN.test(url.searchParams.get('signature') ?? '') ||
    !expires ||
    !/^\d+$/.test(expires)
  ) {
    return { type: 'reject', status: 403, message: 'Missing signature.' };
  }

  // The API rejects them too, but checking the expiry (seconds since the epoch) needs no secret.
  if (Number(expires) * 1000 <= now.getTime()) {
    return { type: 'reject', status: 403, message: 'URL expired.' };
  }

  return {
    type: 'forward',
    url: `${config.apiOrigin.replace(/\/+$/, '')}${url.pathname}${url.search}`,
  };
}

export async function handleFallbackProxyRequest(
  request: Request,
  config: FallbackProxyConfig,
  fetchFn: typeof fetch = fetch,
  now = new Date(),
): Promise<Response> {
  const fallbackRequest = createFallbackRequest(request, config, now);

  if (fallbackRequest.type === 'reject') {
    return new Response(fallbackRequest.message, {
      status: fallbackRequest.status,
      headers: { 'content-type': 'text/plain' },
    });
  }

  // No headers of the client are forwarded, the URL carries its own authorization.
  const response = await fetchFn(fallbackRequest.url, { method: request.method });

  if (response.status >= 500) {
    return new Response('Bad gateway.', {
      status: 502,
      headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' },
    });
  }

  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }
  if (!response.ok) {
    headers.set('cache-control', 'no-store');
  }

  // The API's responses (the SDL, or why it was rejected) are safe to pass on.
  return new Response(response.body, { status: response.status, headers });
}
