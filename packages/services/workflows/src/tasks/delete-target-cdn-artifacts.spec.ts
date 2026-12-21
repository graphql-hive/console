import { XMLParser } from 'fast-xml-parser';
import type { JobHelpers } from 'graphile-worker';
import { AwsClient } from '@hive/cdn-script/aws';
import type { Context } from '../context';
import { deleteObjectsWithPrefix, type S3Destination } from '../lib/cdn-artifacts-cleanup';
import { makeLogger } from '../lib/metric-alert-test-utils';
import { task } from './delete-target-cdn-artifacts';

const targetId = '6f1a2b3c-0000-4000-8000-000000000001';
const otherTargetId = '6f1a2b3c-0000-4000-8000-000000000002';
const organizationId = '6f1a2b3c-0000-4000-8000-000000000003';

function createFakeS3(args: { bucket: string; onRequest(): void }) {
  let refusedKey: string | undefined;
  const objects = new Set(
    [targetId, otherTargetId].flatMap(id => [
      `cdn-keys/${id}/key-1`,
      `cdn-legacy-keys/${id}`,
      `apps-enabled/${id}/web/1.0.0`,
      `apps-manifest/${id}/web/1.0.0`,
      `artifact/${id}/sdl`,
      `app/${id}/web/1.0.0/hash-1`,
      `app/${id}/web/1.0.0/hash-2`,
      `app/${id}/web/1.0.0/hash-3`,
    ]),
  );

  const client = new AwsClient({
    accessKeyId: 'key',
    secretAccessKey: 'secret',
    service: 's3',
    retries: 0,
    async fetch(input, init) {
      args.onRequest();
      const url = new URL(String(input));

      // AWS S3 answers 403 when content-md5 or an x-amz-* header is sent unsigned.
      const headers = new Headers(init?.headers);
      const signedHeaders =
        headers.get('authorization')?.split('SignedHeaders=')[1]?.split(',')[0].split(';') ?? [];
      const unsignedHeaders = [...headers.keys()].filter(
        name =>
          (name === 'content-md5' || name.startsWith('x-amz-')) && !signedHeaders.includes(name),
      );
      if (unsignedHeaders.length > 0) {
        return new Response(
          `<Error><Code>AccessDenied</Code><HeadersNotSigned>${unsignedHeaders.join(', ')}</HeadersNotSigned></Error>`,
          { status: 403 },
        );
      }

      if (init?.method === 'POST') {
        const errors: Array<string> = [];
        const { Delete } = new XMLParser({ isArray: name => name === 'Object' }).parse(
          String(init.body),
        );
        for (const { Key: key } of Delete.Object as Array<{ Key: string }>) {
          if (key === refusedKey) {
            errors.push(`<Error><Key>${key}</Key><Code>AccessDenied</Code></Error>`);
          } else {
            objects.delete(key);
          }
        }
        return new Response(`<DeleteResult>${errors.join('')}</DeleteResult>`);
      }

      const prefix = url.searchParams.get('prefix') ?? '';
      const after = url.searchParams.get('continuation-token') ?? '';
      const remaining = [...objects].filter(key => key.startsWith(prefix) && key > after).sort();
      const page = remaining.slice(0, 2);
      const isTruncated = remaining.length > page.length;

      return new Response(
        '<ListBucketResult>' +
          page.map(key => `<Contents><Key>${key}</Key></Contents>`).join('') +
          `<IsTruncated>${isTruncated}</IsTruncated>` +
          (isTruncated ? `<NextContinuationToken>${page.at(-1)}</NextContinuationToken>` : '') +
          '</ListBucketResult>',
      );
    },
  });

  const destination: S3Destination = { client, endpoint: 'http://s3.local', bucket: args.bucket };
  const keysOf = (id: string) => [...objects].filter(key => key.includes(id)).sort();

  return {
    destination,
    keysOf,
    refuse(key: string) {
      refusedKey = key;
    },
  };
}

test('a deleted target is cleaned from every bucket over several runs when S3 is slow, a refused object fails the job, and past the time limit only an interrupted request is a pause', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  let secondsPerRequest = 9;
  const onRequest = () => vi.advanceTimersByTime(secondsPerRequest * 1000);
  const primary = createFakeS3({ bucket: 'artifacts', onRequest });
  const mirror = createFakeS3({ bucket: 'artifacts-mirror', onRequest });

  const context = {
    logger: makeLogger().logger,
    pg: { maybeOneFirst: async () => null },
    s3Destinations: [primary.destination, mirror.destination],
  } as unknown as Context;
  const addJob = vi.fn();
  const helpers = {
    job: { id: 'job-1', attempts: 1, max_attempts: 25, priority: 10 },
    addJob,
    getQueueName: async () => 'target-cdn-artifacts',
  } as unknown as JobHelpers;
  const [taskName, run] = task(context);

  try {
    let payload: unknown = { requestId: 'req-1', input: { targetId, organizationId } };
    for (let runs = 0; payload !== undefined && runs < 20; runs++) {
      const continuationIndex = addJob.mock.calls.length;
      await run(payload, helpers);
      payload = addJob.mock.calls[continuationIndex]?.[1];
    }

    expect(payload).toBeUndefined();
    expect(addJob).toHaveBeenCalledWith(taskName, expect.anything(), {
      queueName: 'target-cdn-artifacts',
      priority: 10,
    });
    expect(mirror.keysOf(targetId)).toEqual([]);
    expect(primary.keysOf(otherTargetId)).toHaveLength(8);

    secondsPerRequest = 0;
    const refusedKey = `app/${otherTargetId}/web/1.0.0/hash-2`;
    primary.refuse(refusedKey);
    await expect(
      run({ requestId: 'req-2', input: { targetId: otherTargetId, organizationId } }, helpers),
    ).rejects.toThrow('AccessDenied');
    expect(primary.keysOf(otherTargetId)).toEqual([refusedKey]);

    const deadline = new AbortController();
    let respond = (): Response => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
    };
    const deleteAfterDeadline = () =>
      deleteObjectsWithPrefix({
        destination: {
          ...primary.destination,
          client: new AwsClient({
            accessKeyId: 'key',
            secretAccessKey: 'secret',
            service: 's3',
            retries: 0,
            logger: { log() {}, warn() {} },
            async fetch() {
              deadline.abort();
              return respond();
            },
          }),
        },
        namespace: 'artifact',
        prefix: `artifact/${targetId}/`,
        shouldPause: () => false,
        signal: deadline.signal,
      });

    await expect(deleteAfterDeadline()).resolves.toMatchObject({ isComplete: false });
    respond = () => new Response('<Error><Code>AccessDenied</Code></Error>', { status: 403 });
    await expect(deleteAfterDeadline()).rejects.toThrow('AccessDenied');
  } finally {
    vi.useRealTimers();
  }
});
