import { parseDateRangeInput } from '../../../../shared/helpers';
import { IdTranslator } from '../../../shared/providers/id-translator';
import { OperationsManager } from '../../providers/operations-manager';
import type { QueryResolvers } from './../../../../__generated__/types';

export const clientStatsByTargets: NonNullable<QueryResolvers['clientStatsByTargets']> = async (
  _,
  { selector },
  { injector },
) => {
  const translator = injector.get(IdTranslator);
  const [organization, project] = await Promise.all([
    translator.translateOrganizationId(selector),
    translator.translateProjectId(selector),
  ]);

  const { clients, totalRequests } = await injector
    .get(OperationsManager)
    .readClientStatsOfTargets({
      organizationId: organization,
      projectId: project,
      targetIds: selector.targetIds,
      period: parseDateRangeInput(selector.period),
    });

  const nodes = clients.map(client => {
    return {
      name: client.name,
      count: client.count,
      percentage: totalRequests === 0 ? 0 : (client.count / totalRequests) * 100,
      versions: [], // TODO: include versions at some point
    };
  });

  return {
    edges: nodes.map(node => ({ node, cursor: '' })),
    pageInfo: {
      hasNextPage: false,
      hasPreviousPage: false,
      endCursor: '',
      startCursor: '',
    },
  };
};
