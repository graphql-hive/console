import type { JobHelpers } from 'graphile-worker';
import { AwsClient } from '@hive/cdn-script/aws';
import type { Context } from '../context';
import type { S3Destination } from '../lib/cdn-artifacts-cleanup';
import { makeLogger } from '../lib/metric-alert-test-utils';
import { task } from './delete-target-cdn-artifacts';

const targetId = '6f1a2b3c-0000-4000-8000-000000000001';
const otherTargetId = '6f1a2b3c-0000-4000-8000-000000000002';
const organizationId = '6f1a2b3c-0000-4000-8000-000000000003';

function createFakeS3(args: { undeletableKey?: string; onRequest(): void }) {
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

      if (init?.method === 'POST') {
        const errors: Array<string> = [];
        for (const [, key] of String(init.body).matchAll(/<Key>([^<]*)<\/Key>/g)) {
          if (key === args.undeletableKey) {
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

  const destination: S3Destination = { client, endpoint: 'http://s3.local', bucket: 'artifacts' };
  const keysOf = (id: string) => [...objects].filter(key => key.includes(id)).sort();

  return { destination, keysOf };
}

test('a deleted target is cleaned from every bucket over several runs, and a refused object fails the job', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  let secondsPerRequest = 20;
  const onRequest = () => vi.advanceTimersByTime(secondsPerRequest * 1000);
  const undeletableKey = `app/${targetId}/web/1.0.0/hash-2`;
  const primary = createFakeS3({ undeletableKey, onRequest });
  const mirror = createFakeS3({ onRequest });

  const context = {
    logger: makeLogger().logger,
    pg: { maybeOneFirst: async () => null },
    s3Destinations: [primary.destination, mirror.destination],
  } as unknown as Context;
  const payload = { requestId: 'req-1', input: { targetId, organizationId } };
  const addJob = vi.fn();
  const helpers = {
    job: { id: 'job-1', attempts: 1, max_attempts: 25, priority: 10, payload },
    addJob,
    getQueueName: async () => 'target-cdn-artifacts',
  } as unknown as JobHelpers;
  const [taskName, run] = task(context);

  try {
    await expect(run(payload, helpers)).resolves.toBeUndefined();
    expect(addJob).toHaveBeenCalledWith(taskName, payload, {
      queueName: 'target-cdn-artifacts',
      priority: 10,
    });
    expect(mirror.keysOf(targetId)).not.toHaveLength(0);

    secondsPerRequest = 0;
    await expect(run(payload, helpers)).rejects.toThrow('AccessDenied');
    expect(primary.keysOf(targetId)).toEqual([undeletableKey]);
    expect(mirror.keysOf(targetId)).toEqual([]);
    expect(primary.keysOf(otherTargetId)).toHaveLength(8);
    expect(mirror.keysOf(otherTargetId)).toHaveLength(8);
    expect(addJob).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
