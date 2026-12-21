import { Injectable, Scope } from 'graphql-modules';
import { z } from 'zod';
import { PostgresDatabasePool, psql } from '@hive/postgres';
import { scheduleCdnArtifactsDeletion } from '@hive/workflows/tasks/schedule-cdn-artifacts-deletion';

@Injectable({
  scope: Scope.Singleton,
})
export class OrganizationStore {
  constructor(private pool: PostgresDatabasePool) {}

  async deleteOrganization(args: { organizationId: string }) {
    return this.pool.transaction('DeleteOrganization', async trx => {
      const tokens = await trx
        .any(
          psql`/* findTokensForDeletion */
            SELECT token FROM tokens WHERE organization_id = ${args.organizationId} AND deleted_at IS NULL
          `,
        )
        .then(z.array(z.object({ token: z.string() })).parse);

      await scheduleCdnArtifactsDeletion(trx, { organizationId: args.organizationId });

      await trx
        .maybeOne(
          psql`/* deleteOrganization */
            DELETE FROM organizations
            WHERE id = ${args.organizationId}
            RETURNING id
          `,
        )
        .then(z.object({ id: z.string() }).parse);

      return { tokens: tokens.map(row => row.token) };
    });
  }
}
