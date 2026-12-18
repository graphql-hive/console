import { describe, expect, it, vi } from 'vitest';
import type { Logger } from '../../shared/providers/logger';
import { AppDeployments } from './app-deployments';

// The provider's import chain reaches the ClickHouse HTTP client, whose module-level setup cannot load under vitest.
vi.mock('../../operations/providers/clickhouse-client', async () => ({
  ClickHouse: class {},
  sql: (await import('@hive/clickhouse')).sql,
}));

const deploymentId = '0c8c6f0e-5d1e-4a5b-9a3f-0d6c8a7b9e11';

describe('AppDeployments.getAffectedAppDeploymentsBySchemaCoordinates', () => {
  it('counts documents found by the input type and by the field alone together', async () => {
    const rowsByQuery: Record<string, unknown[]> = {
      find_affected_app_deployments_query: [
        { coordinate: 'CreateOrderInput', appDeploymentId: deploymentId, affectedDocumentCount: 6 },
      ],
      find_affected_app_deployments_operations_query: [
        { coordinate: 'CreateOrderInput', appDeploymentId: deploymentId, hash: 'new', name: 'New' },
      ],
      find_affected_app_deployments_without_query: [
        {
          withoutCoordinate: 'CreateOrderInput',
          appDeploymentId: deploymentId,
          hash: 'old',
          name: 'Old',
          totalDocuments: 3,
        },
      ],
    };
    const clickhouse = {
      query: async ({ queryId }: { queryId: string }) => ({
        rows: rowsByQuery[queryId]?.length ?? 0,
        data: rowsByQuery[queryId] ?? [],
      }),
    };
    const pool = {
      any: async () => [
        {
          id: deploymentId,
          name: 'app-b',
          version: '1.0.0',
          createdAt: '2026-12-01T00:00:00Z',
          activatedAt: '2026-12-01T00:00:00Z',
          retiredAt: null,
        },
      ],
    };
    const logger = { child: () => logger, debug: vi.fn() } as unknown as Logger;
    const unused = null as never;
    const appDeployments = new AppDeployments(
      logger,
      pool as never,
      unused,
      clickhouse as never,
      unused,
      unused,
      unused,
      unused,
      unused,
      unused,
      true,
    );

    const result = await appDeployments.getAffectedAppDeploymentsBySchemaCoordinates({
      targetId: 'target-id',
      schemaCoordinates: ['CreateOrderInput'],
      withoutCoordinates: [{ coordinate: 'CreateOrderInput.note', without: 'CreateOrderInput' }],
      excludedAppDeploymentNames: null,
    });

    expect(result.get('CreateOrderInput')).toMatchObject([
      { name: 'app-b', totalAffectedOperations: 9 },
    ]);
  });
});
