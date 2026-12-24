import { graphql } from '../__generated__';
import type { CreateContractInput, TargetContractsQuery } from '../__generated__/graphql';
import type { ContractData } from '../contracts';
import { nectar } from '../nectar';
import { longDateOf } from './format';

/** A target's contracts, the tags its latest schema uses, and what the viewer may do with them. */
export const TargetContractsDocument = graphql(`
  query TargetContracts($organizationSlug: String!, $projectSlug: String!, $targetSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          viewerCanModifySettings
          latestValidSchemaVersion {
            id
            tags
          }
          contracts(first: 50) {
            edges {
              node {
                id
                contractName
                createdAt
                includeTags
                excludeTags
                removeUnreachableTypesFromPublicApiSchema
                viewerCanDeleteContract
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateContractDocument = graphql(`
  mutation CreateContract($input: CreateContractInput!) {
    createContract(input: $input) {
      error {
        message
        details {
          contractName
          includeTags
          excludeTags
        }
      }
    }
  }
`);

export const UpdateContractDocument = graphql(`
  mutation UpdateContract($input: UpdateContractInput!) {
    updateContract(input: $input) {
      error {
        message
        details {
          includeTags
          excludeTags
        }
      }
    }
  }
`);

export const DeleteContractDocument = graphql(`
  mutation DeleteContract($input: DeleteContractInput!) {
    deleteContract(input: $input) {
      error {
        message
      }
    }
  }
`);

type Target = NonNullable<
  NonNullable<
    NonNullable<TargetContractsQuery['organizationBySlug']>['projectBySlug']
  >['targetBySlug']
>;

export const contractsTarget = (data: TargetContractsQuery | undefined): Target | undefined =>
  data?.organizationBySlug?.projectBySlug?.targetBySlug ?? undefined;

export type ContractEntry = ContractData & { canDelete: boolean };

/** The contracts as the Contracts block lists them. */
export const toContractRows = (target: Target | undefined): ContractEntry[] =>
  (target?.contracts.edges ?? []).map(({ node }) => ({
    id: node.id,
    name: node.contractName,
    includedTags: [...(node.includeTags ?? [])],
    excludedTags: [...(node.excludeTags ?? [])],
    removeUnreachable: node.removeUnreachableTypesFromPublicApiSchema,
    created: longDateOf(node.createdAt),
    canDelete: node.viewerCanDeleteContract,
  }));

/** Why nectar refused a contract, by the field it is about. Nothing when it went through. */
export type ContractRefusal = { name?: string; tags?: string; message?: string };

const refusalOf = (
  errors: readonly { message: string }[] | undefined,
  error:
    | {
        message: string;
        details?: {
          contractName?: string | null;
          includeTags?: string | null;
          excludeTags?: string | null;
        } | null;
      }
    | null
    | undefined,
): ContractRefusal | undefined => {
  if (errors?.[0]) {
    return { message: errors[0].message };
  }
  if (!error) {
    return undefined;
  }
  const name = error.details?.contractName ?? undefined;
  const tags = error.details?.includeTags ?? error.details?.excludeTags ?? undefined;
  return name || tags ? { name, tags } : { message: error.message };
};

export function createContract(input: CreateContractInput): ContractRefusal | undefined {
  const answer = nectar.mutate(CreateContractDocument, { input });
  return refusalOf(answer.errors, answer.data?.createContract.error);
}

export function updateContract(
  contractId: string,
  tags: { included: string[]; excluded: string[]; remove: boolean },
): ContractRefusal | undefined {
  const answer = nectar.mutate(UpdateContractDocument, {
    input: {
      contractId,
      includeTags: tags.included,
      excludeTags: tags.excluded,
      removeUnreachableTypesFromPublicApiSchema: tags.remove,
    },
  });
  return refusalOf(answer.errors, answer.data?.updateContract.error);
}
