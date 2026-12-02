import { z } from 'zod';
import { psql } from '@hive/postgres';
import { SpanKind, SpanStatusCode, trace } from '@hive/service-common';
import { defineTask, implementTask } from '../kit.js';
import {
  cdnArtifactNamespaces,
  deleteObjectsWithPrefix,
  type S3Destination,
} from '../lib/cdn-artifacts-cleanup.js';
import {
  jobCompleteCounter,
  jobErrorCounter,
  jobFailedCounter,
  jobSuccessCounter,
} from '../metrics.js';

const tracer = trace.getTracer('cdn-artifacts-cleanup');

const timeSliceMs = 30_000;

// Enqueued by `scheduleCdnArtifactsDeletion` in @hive/storage, inside the transaction that deletes
// the target.
export const DeleteTargetCdnArtifactsTask = defineTask({
  name: 'deleteTargetCdnArtifacts',
  schema: z.object({
    targetId: z.uuid(),
    organizationId: z.uuid(),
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
      try {
        const targetExists = await context.pg.maybeOneFirst(
          psql`SELECT 1 FROM "targets" WHERE "id" = ${input.targetId}`,
        );

        if (targetExists !== null) {
          throw new Error('Refusing to delete the CDN artifacts of a target that still exists.');
        }

        const startedAt = Date.now();
        const shouldPause = () => Date.now() - startedAt > timeSliceMs;

        const results = await Promise.allSettled(
          destinations.map(destination =>
            deleteFromDestination(destination, input.targetId, shouldPause),
          ),
        );

        const failures = results.flatMap(result =>
          result.status === 'rejected' ? [result.reason] : [],
        );
        const outcomes = results.flatMap(result =>
          result.status === 'fulfilled' ? [result.value] : [],
        );
        const deletedCount = outcomes.reduce((sum, outcome) => sum + outcome.deletedCount, 0);
        const errorCodes = outcomes.flatMap(outcome => outcome.errorCodes);
        const isComplete = outcomes.every(outcome => outcome.isComplete);

        span.setAttributes({
          'hive.cdn_cleanup.deleted_objects': deletedCount,
          'hive.cdn_cleanup.object_errors': errorCodes.length,
          'hive.cdn_cleanup.is_complete': failures.length === 0 && isComplete,
        });
        logger.info(
          {
            targetId: input.targetId,
            organizationId: input.organizationId,
            deletedCount,
            objectErrorCount: errorCodes.length,
            isComplete,
          },
          'deleted CDN artifacts of a deleted target',
        );

        if (failures.length === 1) {
          throw failures[0];
        }
        if (failures.length > 1) {
          throw new AggregateError(failures, 'Failed to delete CDN artifacts from S3.');
        }
        if (errorCodes.length > 0) {
          throw new Error(
            `S3 refused to delete ${errorCodes.length} objects (${[...new Set(errorCodes)].join(', ')}).`,
          );
        }

        if (!isComplete) {
          await helpers.addJob(DeleteTargetCdnArtifactsTask.name, helpers.job.payload, {
            queueName: (await helpers.getQueueName()) ?? undefined,
            priority: helpers.job.priority,
          });
        }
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
});

async function deleteFromDestination(
  destination: S3Destination,
  targetId: string,
  shouldPause: () => boolean,
) {
  const errorCodes: Array<string> = [];
  let deletedCount = 0;

  for (const namespace of cdnArtifactNamespaces) {
    if (shouldPause()) {
      return { deletedCount, errorCodes, isComplete: false };
    }

    const prefix = namespace.prefix(targetId);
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
      return { deletedCount, errorCodes, isComplete: false };
    }
  }

  return { deletedCount, errorCodes, isComplete: true };
}
