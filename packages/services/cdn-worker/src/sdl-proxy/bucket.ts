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

/** Only objects the API hands out presigned URLs for can be requested. */
const ALLOWED_KEY_PREFIXES = ['/sdl/', '/artifact/'];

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

export function createBucketRequest(
  request: Request,
  config: BucketProxyConfig,
): BucketProxyResult {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return { type: 'reject', status: 405, message: 'Method not allowed.' };
  }

  const url = new URL(request.url);

  if (!ALLOWED_KEY_PREFIXES.some(prefix => url.pathname.startsWith(prefix))) {
    return { type: 'reject', status: 404, message: 'Not found.' };
  }

  if (!url.searchParams.has('X-Amz-Signature')) {
    return { type: 'reject', status: 403, message: 'Missing signature.' };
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
  const url = new URL(requestUrl);
  const date = url.searchParams.get('X-Amz-Date');
  const expires = Number(url.searchParams.get('X-Amz-Expires'));
  const match = date?.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);

  if (!match || !Number.isInteger(expires) || expires <= 0) {
    return 'no-store';
  }

  const [, year, month, day, hours, minutes, seconds] = match;
  const signedAt = Date.UTC(+year, +month - 1, +day, +hours, +minutes, +seconds);
  const maxAge = Math.floor((signedAt + expires * 1000 - now.getTime()) / 1000);

  return maxAge > 0 ? `public, max-age=${maxAge}, s-maxage=${maxAge}, immutable` : 'no-store';
}

export async function handleBucketProxyRequest(
  request: Request,
  config: BucketProxyConfig,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  const bucketRequest = createBucketRequest(request, config);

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
    response.ok || response.status === 304 ? getCacheControl(request.url) : 'no-store',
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
