import { IdTranslator } from '../../../shared/providers/id-translator';
import { SchemaManager } from '../../providers/schema-manager';
import { toGraphQLSchemaCheck } from '../../to-graphql-schema-check';
import { areSchemaCheckChangesRequested, isSDLRequested } from '../Target';
import type { MutationResolvers } from './../../../../__generated__/types';

export const approveFailedSchemaCheck: NonNullable<
  MutationResolvers['approveFailedSchemaCheck']
> = async (_, { input }, { injector }, info) => {
  const [organizationId, projectId, targetId] = await Promise.all([
    injector.get(IdTranslator).translateOrganizationId(input),
    injector.get(IdTranslator).translateProjectId(input),
    injector.get(IdTranslator).translateTargetId(input),
  ]);

  const result = await injector.get(SchemaManager).approveFailedSchemaCheck({
    organizationId,
    projectId,
    targetId,
    schemaCheckId: input.schemaCheckId,
    comment: input.comment,
    author: input.author,
    // Only load what the mutation's selection reads.
    withSDL: isSDLRequested(info),
    withChanges: areSchemaCheckChangesRequested(info),
  });

  if (result.type === 'error') {
    return {
      error: {
        message: result.reason,
      },
    };
  }

  return {
    ok: {
      schemaCheck: toGraphQLSchemaCheck(
        {
          organizationId,
          projectId,
        },
        result.schemaCheck,
      ),
    },
  };
};
