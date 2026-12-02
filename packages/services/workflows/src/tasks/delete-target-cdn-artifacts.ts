import { z } from 'zod';
import { psql } from '@hive/postgres';
import { SpanKind, SpanStatusCode, trace } from '@hive/service-common';
import { defineTask, implementTask } from '../kit.js';
import {
  cdnArtifactNamespaces,
  deleteObjectsWithPrefix,
  destinationLabel,
  type S3Destination,
} from '../lib/cdn-artifacts-cleanup.js';
import {
  jobCompleteCounter,
  jobErrorCounter,
  jobFailedCounter,
  jobSuccessCounter,
} from '../metrics.js';

const tracer = trace.getTracer('cdn-artifacts-cleanup');

// A run must end inside the pod's 60 second termination grace (deployment/utils/service-deployment.ts):
// a job killed mid-run keeps its queue locked for four hours.
const pauseAfterMs = 40_000;
const deadlineMs = 45_000;

// Enqueued by `scheduleCdnArtifactsDeletion` in @hive/storage, inside the transaction that deletes
// the target.
export const DeleteTargetCdnArtifactsTask = defineTask({
  name: 'deleteTargetCdnArtifacts',
  schema: z.object({
    targetId: z.uuid(),
    organizationId: z.uuid(),
    /** Set on the continuation of a run that reached its time limit, per `destinationLabel`. */
    finishedNamespaces: z.record(z.string(), z.array(z.string())).optional(),
  }),
});

// Creates the series at 0, so `increase()` in the CdnArtifactCleanupJobFailed alert and on the
// CDN-Artifact-Cleanup dashboard sees the first job of a pod.
for (const counter of [jobCompleteCounter, jobSuccessCounter, jobErrorCounter, jobFailedCounter]) {
  counter.inc({ task_identifier: DeleteTargetCdnArtifactsTask.name }, 0);
}

export const task = implementTask(DeleteTargetCdnArtifactsTask, async args => {
  const { input, context, helpers, logger } = args;
  const destinations = context.s3Destinations;

  if (destinations === null) {
    throw new Error('S3 is not configured.');
  }

  return tracer.startActiveSpan(
    'deleteTargetCdnArtifacts',
    {
      kind: SpanKind.INTERNAL,
      attributes: {
        'hive.target.id': input.targetId,
        'hive.organization.id': input.organizationId,
        'request.id': args.requestId,
        'job.id': helpers.job.id,
        'job.attempt': helpers.job.attempts,
      },
    },
    async span => {
      let outcome: 'complete' | 'paused' | 'failed' = 'failed';

      try {
        const targetExists = await context.pg.maybeOneFirst(
          psql`SELECT 1 FROM "targets" WHERE "id" = ${input.targetId}`,
        );

        if (targetExists !== null) {
          throw new Error('Refusing to delete the CDN artifacts of a target that still exists.');
        }

        const startedAt = Date.now();
        const shouldPause = () => Date.now() - startedAt > pauseAfterMs;
        const deadline = AbortSignal.timeout(deadlineMs);

        const results = await Promise.allSettled(
          destinations.map(destination =>
            deleteFromDestination({
              destination,
              targetId: input.targetId,
              finishedNamespaces: input.finishedNamespaces?.[destinationLabel(destination)] ?? [],
              shouldPause,
              signal: deadline,
            }),
          ),
        );

        const failures = results.flatMap((result, index) =>
          result.status === 'rejected'
            ? [{ destination: destinationLabel(destinations[index]), reason: result.reason }]
            : [],
        );
        const reports = results.flatMap(result =>
          result.status === 'fulfilled' ? [result.value] : [],
        );
        const deletedCount = reports.reduce((sum, report) => sum + report.deletedCount, 0);
        const errorCodes = reports.flatMap(report => report.errorCodes);
        const isPaused = reports.some(report => !report.isComplete);
        const hasProgressed = reports.some(report => report.hasProgressed);

        if (failures.length === 0 && errorCodes.length === 0 && (!isPaused || hasProgressed)) {
          outcome = isPaused ? 'paused' : 'complete';
        }

        span.setAttributes({
          'hive.cdn_cleanup.deleted_objects': deletedCount,
          'hive.cdn_cleanup.object_errors': errorCodes.length,
        });
        logger.info(
          {
            targetId: input.targetId,
            organizationId: input.organizationId,
            deletedCount,
            objectErrorCount: errorCodes.length,
            outcome,
          },
          'deleted CDN artifacts of a deleted target',
        );

        if (failures.length > 0) {
          throw new AggregateError(
            failures.map(failure => failure.reason),
            failures
              .map(
                ({ destination, reason }) =>
                  `${destination}: ${reason instanceof Error ? reason.message : String(reason)}`,
              )
              .join('; '),
          );
        }
        if (errorCodes.length > 0) {
          throw new Error(
            `S3 refused to delete ${errorCodes.length} objects (${[...new Set(errorCodes)].join(', ')}).`,
          );
        }

        if (isPaused) {
          if (!hasProgressed) {
            throw new Error('S3 was too slow for the cleanup to progress before its time limit.');
          }

          const finishedNamespaces = Object.fromEntries(
            reports.map(report => [report.destination, report.finishedNamespaces]),
          );
          await helpers.addJob(
            DeleteTargetCdnArtifactsTask.name,
            { requestId: args.requestId, input: { ...input, finishedNamespaces } },
            {
              queueName: (await helpers.getQueueName()) ?? undefined,
              priority: helpers.job.priority,
            },
          );
        }
      } catch (error) {
        outcome = 'failed';
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : String(error),
        });
        throw error;
      } finally {
        span.setAttribute('hive.cdn_cleanup.outcome', outcome);
        span.end();
      }
    },
  );
});

async function deleteFromDestination(args: {
  destination: S3Destination;
  targetId: string;
  finishedNamespaces: ReadonlyArray<string>;
  shouldPause(): boolean;
  signal: AbortSignal;
}) {
  const { destination, shouldPause, signal } = args;
  const finishedNamespaces = [...args.finishedNamespaces];
  const errorCodes: Array<string> = [];
  let deletedCount = 0;
  const report = (isComplete: boolean) => ({
    destination: destinationLabel(destination),
    deletedCount,
    errorCodes,
    finishedNamespaces,
    hasProgressed: deletedCount > 0 || finishedNamespaces.length > args.finishedNamespaces.length,
    isComplete,
  });

  for (const namespace of cdnArtifactNamespaces) {
    if (finishedNamespaces.includes(namespace.name)) {
      continue;
    }
    if (shouldPause() || signal.aborted) {
      return report(false);
    }

    const prefix = namespace.prefix(args.targetId);
    const result = await tracer.startActiveSpan(
      'deleteObjectsWithPrefix',
      {
        kind: SpanKind.INTERNAL,
        attributes: {
          'server.address': new URL(destination.endpoint).hostname,
          'hive.s3.bucket': destination.bucket,
          'hive.s3.prefix': prefix,
          'hive.cdn_cleanup.namespace': namespace.name,
        },
      },
      async span => {
        try {
          const result = await deleteObjectsWithPrefix({
            destination,
            namespace: namespace.name,
            prefix,
            shouldPause,
            signal,
          });
          span.setAttributes({
            'hive.cdn_cleanup.deleted_objects': result.deletedCount,
            'hive.cdn_cleanup.object_errors': result.errorCodes.length,
          });
          return result;
        } catch (error) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: error instanceof Error ? error.message : String(error),
          });
          throw error;
        } finally {
          span.end();
        }
      },
    );

    deletedCount += result.deletedCount;
    errorCodes.push(...result.errorCodes);

    if (!result.isComplete) {
      return report(false);
    }
    if (result.errorCodes.length === 0) {
      finishedNamespaces.push(namespace.name);
    }
  }

  return report(true);
}
