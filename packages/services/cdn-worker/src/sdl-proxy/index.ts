import { handleBucketProxyRequest } from './bucket';
import { handleFallbackProxyRequest } from './fallback';
import { routeRequest, type BucketRoute } from './route';

/**
 * Proxies SDL download URLs handed out by the API, so they expose neither the endpoint of the bucket
 * nor the API's origin. The first path segment is the id of the bucket the request is for:
 * - `<origin>/<bucket id>/<key>?<query>`: presigned S3 URLs, forwarded to the bucket (see `./bucket`).
 * - `<origin>/<fallback bucket id>/sdl/v1/…?<query>`: signed URLs of the API's legacy SDL endpoint,
 *   which serves SDLs that are only stored in the database (see `./fallback`).
 *
 * Requests for other paths are not handled, so they reach the other handlers of the CDN.
 */
export type SdlProxyConfig = {
  bucket: {
    id: string;
    /** The endpoint of the bucket the API presigns its URLs for. */
    endpoint: string;
    bucketName: string;
  };
  fallback: {
    id: string;
    /** The origin of the API that serves the legacy SDL endpoint. */
    apiOrigin: string;
  };
};

/**
 * Cache of the edge location (Cloudflare's Cache API), keyed by the full signed URL. It honors the
 * `cache-control` of the responses, so an entry lives until its URL expires.
 */
export type SdlProxyCache = {
  match(request: Request): Promise<Response | undefined>;
  /** Called without waiting for it, so the response is not delayed by the write. */
  put(request: Request, response: Response): void;
};

/** Requests that ask for a part of the object or a revalidation are not served from the cache. */
const UNCACHED_REQUEST_HEADERS = ['range', 'if-none-match', 'if-modified-since', 'if-match'];

function isCacheable(request: Request) {
  return (
    request.method === 'GET' && UNCACHED_REQUEST_HEADERS.every(name => !request.headers.has(name))
  );
}

/** Only complete objects with a lifetime are cached; expired URLs and rejections are `no-store`. */
function isCacheableResponse(response: Response) {
  const cacheControl = response.headers.get('cache-control') ?? '';
  return (
    response.status === 200 && /\bmax-age=\d+/.test(cacheControl) && !/no-store/.test(cacheControl)
  );
}

/** First path segments the CDN uses itself; legacy CDN URLs start with a target id (a UUID). */
const RESERVED_IDS = ['artifacts', '_health'];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertValidBucketId(id: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(id) || RESERVED_IDS.includes(id) || UUID_PATTERN.test(id)) {
    throw new Error(`Invalid SDL proxy bucket id "${id}".`);
  }
}

export function createSdlProxyHandler(
  config: SdlProxyConfig,
  fetchFn: typeof fetch = (...args) => fetch(...args),
  cache: SdlProxyCache | null = null,
) {
  assertValidBucketId(config.bucket.id);
  assertValidBucketId(config.fallback.id);
  if (config.bucket.id === config.fallback.id) {
    throw new Error('The SDL proxy bucket ids must be different.');
  }

  function forward(route: BucketRoute): Promise<Response> {
    if (route.bucketId === config.fallback.id) {
      return handleFallbackProxyRequest(
        route.request,
        { apiOrigin: config.fallback.apiOrigin },
        fetchFn,
      );
    }

    return handleBucketProxyRequest(
      route.request,
      { endpoint: config.bucket.endpoint, bucket: config.bucket.bucketName },
      fetchFn,
    );
  }

  return async function handleSdlProxyRequest(request: Request): Promise<Response | undefined> {
    const route = routeRequest(request, [config.bucket.id, config.fallback.id]);

    if (route === null) {
      return undefined;
    }

    if (cache === null || !isCacheable(request)) {
      return forward(route);
    }

    // The signature is part of the URL, so only holders of a URL can get its cached response.
    const cacheKey = new Request(request.url, { method: 'GET' });
    const cached = await cache.match(cacheKey).catch(() => undefined);

    if (cached) {
      return cached;
    }

    const response = await forward(route);

    if (isCacheableResponse(response)) {
      cache.put(cacheKey, response.clone());
    }

    return response;
  };
}
