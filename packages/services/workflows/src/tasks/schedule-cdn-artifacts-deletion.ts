import { z } from 'zod';
import { psql, type CommonQueryMethods } from '@hive/postgres';
import { getRequestId, SpanStatusCode, trace } from '@hive/service-common';
import { defineTask } from '../kit.js';

const tracer = trace.getTracer('cdn-artifacts-cleanup');

export const DeleteTargetCdnArtifactsTask = defineTask({
  name: 'deleteTargetCdnArtifacts',
  schema: z.object({
    targetId: z.uuid(),
    organizationId: z.uuid(),
    /** Set on the continuation of a run that reached its time limit, per `destinationLabel`. */
    finishedNamespaces: z.record(z.string(), z.array(z.string())).optional(),
  }),
});

// Enqueues one `DeleteTargetCdnArtifactsTask` job per target. Must run on the transaction that
// deletes the targets, before the DELETE, so the jobs commit or roll back with it.
export async function scheduleCdnArtifactsDeletion(
  trx: CommonQueryMethods,
  scope: { targetId: string } | { projectId: string } | { organizationId: string },
) {
  const condition =
    'targetId' in scope
      ? psql`t."id" = ${scope.targetId}`
      : 'projectId' in scope
        ? psql`t."project_id" = ${scope.projectId}`
        : psql`p."org_id" = ${scope.organizationId}`;

  // The tracing interceptor drops statements that mention `graphile_worker.`, hence the span.
  await tracer.startActiveSpan('scheduleCdnArtifactsDeletion', async span => {
    try {
      const jobs = await trx.any(psql`/* scheduleCdnArtifactsDeletion */
        SELECT j."id"
        FROM (
          SELECT array_agg(
            (
              ${DeleteTargetCdnArtifactsTask.name}::text,
              json_strip_nulls(json_build_object(
                'requestId', ${getRequestId() ?? null}::text,
                'input', json_build_object(
                  'targetId', t."id"::text,
                  'organizationId', p."org_id"::text
                )
              )),
              'target-cdn-artifacts',
              NOW() + INTERVAL '5 minutes',
              NULL,
              NULL,
              10,
              NULL
            )::graphile_worker.job_spec
          ) AS "specs"
          FROM "targets" AS t
          INNER JOIN "projects" AS p ON p."id" = t."project_id"
          WHERE ${condition}
          HAVING count(*) > 0
        ) AS s,
        LATERAL graphile_worker.add_jobs(s."specs") AS j
      `);

      span.setAttributes({
        'hive.target.id': 'targetId' in scope ? scope.targetId : undefined,
        'hive.project.id': 'projectId' in scope ? scope.projectId : undefined,
        'hive.organization.id': 'organizationId' in scope ? scope.organizationId : undefined,
        'hive.cdn_cleanup.enqueued_jobs': jobs.length,
      });
    } catch (error) {
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error instanceof Error ? error.message : String(error),
      });
      throw error;
    } finally {
      span.end();
    }
  });
}
