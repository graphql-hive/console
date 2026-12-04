/**
 * Proxies presigned GET URLs to an S3 compatible bucket, so the bucket's endpoint is not exposed
 * and the bucket can be switched without changing the public URL.
 *
 * The API presigns `<bucket endpoint>/<bucket>/<key>?<query>` and replaces `<bucket endpoint>/<bucket>`
 * with `<proxy origin>/<bucket id>`. Once the bucket id is removed (see `./route`), the proxy reverses that rewrite,
 * so the request reaches the bucket with the exact path and query that were signed, and the bucket validates the signature.
 * No credentials are used, it cannot read anything that was not presigned by the API.
 */

export type BucketProxyConfig = {
  /** The endpoint of the bucket, e.g. `https://<account id>.r2.cloudflarestorage.com`. */
  endpoint: string;
  bucket: string;
};

/**
 * Only keys of objects the API hands out presigned URLs for can be requested, so requests for
 * other keys are rejected without a request to the bucket:
 * - SDLs: `sdl/<organization id>/sha256/<sha256>`
 * - Artifacts: `artifact/<target id>/<path>`, without empty segments.
 */
const ALLOWED_KEY_PATTERNS = [
  /^\/sdl\/[^/]+\/sha256\/[0-9a-f]{64}$/,
  /^\/artifact\/[^/]+(\/[^/]+)+$/,
];

/** SigV4 signatures are hex encoded SHA-256 HMACs. */
const SIGNATURE_PATTERN = /^[0-9a-f]{64}$/;

/** Request headers forwarded to the bucket. Signed URLs only sign the host, so others can be dropped. */
const FORWARDED_REQUEST_HEADERS = ['range', 'if-none-match', 'if-modified-since', 'if-match'];

/** Response headers forwarded from the bucket. */
const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'content-length',
  'content-range',
  'accept-ranges',
  'etag',
  'last-modified',
];

export type BucketProxyResult =
  | { type: 'forward'; url: string; headers: Headers }
  | { type: 'reject'; status: number; message: string };

/**
 * When a presigned URL expires (`X-Amz-Date` + `X-Amz-Expires`), or `null` when the URL has no valid expiry.
 * Reading it needs no credentials, so expired URLs are rejected without a request to the bucket.
 */
export function getPresignedUrlExpiry(url: URL): Date | null {
  const date = url.searchParams.get('X-Amz-Date');
  const expires = Number(url.searchParams.get('X-Amz-Expires'));
  const match = date?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);

  if (!match || !Number.isInteger(expires) || expires <= 0) {
    return null;
  }

  const [, year, month, day, hours, minutes, seconds] = match;
  return new Date(Date.UTC(+year, +month - 1, +day, +hours, +minutes, +seconds) + expires * 1000);
}

export function createBucketRequest(
  request: Request,
  config: BucketProxyConfig,
  now = new Date(),
): BucketProxyResult {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return { type: 'reject', status: 405, message: 'Method not allowed.' };
  }

  const url = new URL(request.url);

  if (!ALLOWED_KEY_PATTERNS.some(pattern => pattern.test(url.pathname))) {
    return { type: 'reject', status: 404, message: 'Not found.' };
  }

  const expiresAt = getPresignedUrlExpiry(url);

  if (
    !SIGNATURE_PATTERN.test(url.searchParams.get('X-Amz-Signature') ?? '') ||
    expiresAt === null
  ) {
    return { type: 'reject', status: 403, message: 'Missing signature.' };
  }

  // The bucket rejects them too, but checking the expiry needs no credentials.
  if (expiresAt.getTime() <= now.getTime()) {
    return { type: 'reject', status: 403, message: 'URL expired.' };
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }

  return {
    type: 'forward',
    // The path and query are kept as they were signed, including their encoding.
    url: `${config.endpoint.replace(/\/+$/, '')}/${config.bucket}${url.pathname}${url.search}`,
    headers,
  };
}

/**
 * The bucket has no cache headers for the objects, presigned URLs are cacheable until they expire.
 * The content behind a key never changes, so shared caches can serve it to everyone holding the same URL.
 */
export function getCacheControl(requestUrl: string, now = new Date()): string {
  const expiresAt = getPresignedUrlExpiry(new URL(requestUrl));

  if (expiresAt === null) {
    return 'no-store';
  }

  const maxAge = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);

  return maxAge > 0 ? `public, max-age=${maxAge}, s-maxage=${maxAge}, immutable` : 'no-store';
}

export async function handleBucketProxyRequest(
  request: Request,
  config: BucketProxyConfig,
  fetchFn: typeof fetch = fetch,
  now = new Date(),
): Promise<Response> {
  const bucketRequest = createBucketRequest(request, config, now);

  if (bucketRequest.type === 'reject') {
    return new Response(bucketRequest.message, {
      status: bucketRequest.status,
      headers: { 'content-type': 'text/plain' },
    });
  }

  const response = await fetchFn(bucketRequest.url, {
    method: request.method,
    headers: bucketRequest.headers,
  });

  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }
  headers.set(
    'cache-control',
    response.ok || response.status === 304 ? getCacheControl(request.url, now) : 'no-store',
  );

  // Do not leak error details of the bucket.
  if (!response.ok && response.status !== 304) {
    const status = response.status === 403 || response.status === 404 ? response.status : 502;
    return new Response(status === 502 ? 'Bad gateway.' : 'Not found or URL expired.', {
      status,
      headers,
    });
  }

  return new Response(response.body, { status: response.status, headers });
}
