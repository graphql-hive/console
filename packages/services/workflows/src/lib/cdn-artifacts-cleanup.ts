import { createHash } from 'node:crypto';
import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import type { AwsClient } from '@hive/cdn-script/aws';
import {
  cdnArtifactCleanupObjectErrors,
  cdnArtifactCleanupObjectsDeleted,
  cdnArtifactCleanupS3RequestDuration,
} from '../metrics.js';

export type S3Destination = {
  client: AwsClient;
  endpoint: string;
  bucket: string;
};

// Must cover every key the API writes per target: `artifact-storage-reader.ts` in the CDN worker
// and `cdn.provider.ts` in the API build them. Access keys go first so the CDN stops serving early.
export const cdnArtifactNamespaces = [
  { name: 'cdn-keys', prefix: (targetId: string) => `cdn-keys/${targetId}/` },
  { name: 'cdn-legacy-keys', prefix: (targetId: string) => `cdn-legacy-keys/${targetId}` },
  { name: 'apps-enabled', prefix: (targetId: string) => `apps-enabled/${targetId}/` },
  { name: 'apps-manifest', prefix: (targetId: string) => `apps-manifest/${targetId}/` },
  { name: 'artifact', prefix: (targetId: string) => `artifact/${targetId}/` },
  { name: 'app', prefix: (targetId: string) => `app/${targetId}/` },
] as const;

export type CdnArtifactNamespace = (typeof cdnArtifactNamespaces)[number]['name'];

type S3Operation = 'list_objects' | 'delete_objects';

const requestTimeoutMs = 10_000;

const xmlParser = new XMLParser({
  parseTagValue: false,
  trimValues: false,
  htmlEntities: true,
  isArray: (_name, path) => path === 'ListBucketResult.Contents' || path === 'DeleteResult.Error',
});
const xmlBuilder = new XMLBuilder({ ignoreAttributes: false });

type ListObjectsResponse = {
  ListBucketResult?: {
    IsTruncated?: string;
    NextContinuationToken?: string;
    Contents?: Array<{ Key: string }>;
  };
};

type DeleteObjectsResponse = {
  DeleteResult?: { Error?: Array<{ Code?: string }> };
};

export function destinationLabel(destination: S3Destination) {
  return destination.endpoint + '/' + destination.bucket;
}

// Creates the series at 0, so `increase()` on the CDN-Artifact-Cleanup dashboard sees the first
// deletions of a pod.
export function initCdnArtifactCleanupMetrics(destinations: ReadonlyArray<S3Destination>) {
  for (const destination of destinations) {
    const destinationName = destinationLabel(destination);
    for (const namespace of cdnArtifactNamespaces) {
      cdnArtifactCleanupObjectsDeleted.inc(
        { destination: destinationName, namespace: namespace.name },
        0,
      );
    }
    for (const operation of ['list_objects', 'delete_objects'] satisfies Array<S3Operation>) {
      cdnArtifactCleanupS3RequestDuration.zero({
        destination: destinationName,
        operation,
        status_code: 200,
      });
    }
  }
}

export async function deleteObjectsWithPrefix(args: {
  destination: S3Destination;
  namespace: CdnArtifactNamespace;
  prefix: string;
  shouldPause(): boolean;
  /** Aborts the requests in flight; what was deleted until then is still reported. */
  signal: AbortSignal;
}): Promise<{ deletedCount: number; errorCodes: Array<string>; isComplete: boolean }> {
  const { destination, prefix } = args;
  const destinationName = destinationLabel(destination);
  const errorCodes: Array<string> = [];
  let deletedCount = 0;
  let continuationToken: string | undefined;

  do {
    try {
      const page = await listObjects(destination, prefix, continuationToken, args.signal);

      const foreignKey = page.keys.find(key => !key.startsWith(prefix));
      if (foreignKey !== undefined) {
        throw new Error(`S3 listed "${foreignKey}" for the prefix "${prefix}".`);
      }

      if (page.keys.length > 0) {
        const pageErrorCodes = await deleteObjects(destination, page.keys, args.signal);
        const pageDeletedCount = page.keys.length - pageErrorCodes.length;
        deletedCount += pageDeletedCount;
        errorCodes.push(...pageErrorCodes);
        cdnArtifactCleanupObjectsDeleted.inc(
          { destination: destinationName, namespace: args.namespace },
          pageDeletedCount,
        );
        for (const code of pageErrorCodes) {
          cdnArtifactCleanupObjectErrors.inc({ destination: destinationName, code });
        }
      }

      continuationToken = page.nextContinuationToken;
    } catch (error) {
      if (
        args.signal.aborted &&
        error instanceof DOMException &&
        (error.name === 'AbortError' || error.name === 'TimeoutError')
      ) {
        return { deletedCount, errorCodes, isComplete: false };
      }
      throw error;
    }

    if (continuationToken !== undefined && args.shouldPause()) {
      return { deletedCount, errorCodes, isComplete: false };
    }
  } while (continuationToken !== undefined);

  return { deletedCount, errorCodes, isComplete: true };
}

async function listObjects(
  destination: S3Destination,
  prefix: string,
  continuationToken: string | undefined,
  signal: AbortSignal,
) {
  const url = new URL(destination.endpoint + '/' + destination.bucket);
  url.searchParams.set('list-type', '2');
  url.searchParams.set('prefix', prefix);
  url.searchParams.set('max-keys', '1000');
  if (continuationToken !== undefined) {
    url.searchParams.set('continuation-token', continuationToken);
  }

  const body = await request(destination, 'list_objects', url.toString(), {
    method: 'GET',
    signal,
  });
  const listing = (xmlParser.parse(body) as ListObjectsResponse).ListBucketResult;

  if (listing === undefined) {
    throw new Error(`S3 returned an unexpected list_objects response: ${body.slice(0, 500)}`);
  }

  const isTruncated = listing.IsTruncated === 'true';
  if (isTruncated && listing.NextContinuationToken === undefined) {
    throw new Error('S3 returned a truncated listing without a continuation token.');
  }

  return {
    keys: (listing.Contents ?? []).map(object => object.Key),
    nextContinuationToken: isTruncated ? listing.NextContinuationToken : undefined,
  };
}

async function deleteObjects(destination: S3Destination, keys: Array<string>, signal: AbortSignal) {
  const body: string = xmlBuilder.build({
    Delete: {
      '@_xmlns': 'http://s3.amazonaws.com/doc/2006-03-01/',
      Quiet: true,
      Object: keys.map(key => ({ Key: key })),
    },
  });

  const responseBody = await request(
    destination,
    'delete_objects',
    destination.endpoint + '/' + destination.bucket + '?delete',
    {
      method: 'POST',
      body,
      headers: {
        'content-type': 'application/xml',
        'content-md5': createHash('md5').update(body).digest('base64'),
      },
      signal,
    },
  );

  const result = (xmlParser.parse(responseBody) as DeleteObjectsResponse).DeleteResult;

  if (result === undefined) {
    throw new Error(
      `S3 returned an unexpected delete_objects response: ${responseBody.slice(0, 500)}`,
    );
  }

  return (result.Error ?? []).map(error => error.Code ?? 'Unknown');
}

async function request(
  destination: S3Destination,
  operation: S3Operation,
  url: string,
  init: {
    method: 'GET' | 'POST';
    body?: string;
    headers?: Record<string, string>;
    signal: AbortSignal;
  },
) {
  const startedAt = performance.now();
  let statusCode: number | 'none' = 'none';

  try {
    const response = await destination.client.fetch(url, {
      method: init.method,
      body: init.body,
      headers: {
        ...init.headers,
        'x-amz-content-sha256': createHash('sha256')
          .update(init.body ?? '')
          .digest('hex'),
      },
      aws: { signQuery: false },
      timeout: requestTimeoutMs,
      signal: init.signal,
    });
    statusCode = response.status;
    const body = await response.text();

    if (response.status !== 200) {
      throw new Error(
        `S3 ${operation} failed with status ${response.status}: ${body.slice(0, 500)}`,
      );
    }

    return body;
  } finally {
    cdnArtifactCleanupS3RequestDuration.observe(
      { destination: destinationLabel(destination), operation, status_code: statusCode },
      (performance.now() - startedAt) / 1000,
    );
  }
}
