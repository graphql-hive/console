/**
 * All buckets are served on one hostname, the first path segment is the id of the bucket:
 * `<origin>/<bucket id>/<path>?<query>`.
 */
export type BucketRoute = {
  bucketId: string;
  /** The request with the bucket id removed from its path: `<origin>/<path>?<query>`. */
  request: Request;
};

export function routeRequest(
  request: Request,
  bucketIds: ReadonlyArray<string>,
): BucketRoute | null {
  const url = new URL(request.url);
  const separator = url.pathname.indexOf('/', 1);

  if (separator === -1) {
    return null;
  }

  const bucketId = url.pathname.slice(1, separator);

  if (!bucketIds.includes(bucketId)) {
    return null;
  }

  // The path and query are kept as they were signed, including their encoding.
  return {
    bucketId,
    request: new Request(`${url.origin}${url.pathname.slice(separator)}${url.search}`, request),
  };
}
