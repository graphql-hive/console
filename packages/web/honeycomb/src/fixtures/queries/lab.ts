import { graphql } from '../__generated__';
import type { LabQuery } from '../__generated__/graphql';
import { labText } from '../lab';
import { nectar } from '../nectar';

/** Whether the viewer may open Lab on a target. Asking for its schema without that is refused. */
export const LabAccessDocument = graphql(`
  query LabAccess($selector: TargetSelectorInput!) {
    target(reference: { bySelector: $selector }) {
      id
      viewerCanViewLaboratory
    }
  }
`);

/** What Lab opens with for a target: its schema, saved operations, script and field usage. */
export const LabDocument = graphql(`
  query Lab($selector: TargetSelectorInput!, $period: DateRangeInput!) {
    lab(selector: $selector) {
      schema
    }
    target(reference: { bySelector: $selector }) {
      id
      slug
      viewerCanModifyLaboratory
      viewerCanModifyPreflightScript
      preflightScript {
        id
        sourceCode
      }
      documentCollections(first: 50) {
        edges {
          node {
            id
            name
            operations(first: 100) {
              edges {
                node {
                  id
                  name
                  query
                  variables
                }
              }
            }
          }
        }
      }
      latestValidSchemaVersion {
        id
        explorer(usage: { period: $period }) {
          types {
            __typename
            name
            ... on GraphQLObjectType {
              fields {
                name
                usage {
                  total
                }
              }
            }
            ... on GraphQLInterfaceType {
              fields {
                name
                usage {
                  total
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateLabOperationDocument = graphql(`
  mutation CreateLabOperation(
    $selector: TargetSelectorInput!
    $input: CreateDocumentCollectionOperationInput!
  ) {
    createOperationInDocumentCollection(selector: $selector, input: $input) {
      ok {
        operation {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const UpdateLabOperationDocument = graphql(`
  mutation UpdateLabOperation(
    $selector: TargetSelectorInput!
    $input: UpdateDocumentCollectionOperationInput!
  ) {
    updateOperationInDocumentCollection(selector: $selector, input: $input) {
      ok {
        operation {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const UpdatePreflightScriptDocument = graphql(`
  mutation UpdatePreflightScript($input: UpdatePreflightScriptInput!) {
    updatePreflightScript(input: $input) {
      ok {
        preflightScript {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export type LabSelector = { organizationSlug: string; projectSlug: string; targetSlug: string };

/** The thirty days field usage is counted over, as the API takes a period. */
export const labPeriod = (now: Date) => ({
  from: new Date(now.getTime() - 30 * 24 * 3_600_000).toISOString(),
  to: now.toISOString(),
});

type Target = NonNullable<LabQuery['target']>;

export function toLabCollections(target: Target | null | undefined) {
  return (target?.documentCollections.edges ?? []).map(({ node }) => ({
    id: node.id,
    name: node.name,
    operations: node.operations.edges.map(({ node: operation }) => ({
      id: operation.id,
      name: operation.name,
      query: operation.query,
      variables: operation.variables ?? undefined,
    })),
  }));
}

/** How often each field was requested, by schema coordinate. */
export function toLabFieldNotes(target: Target | null | undefined) {
  const notes = new Map<string, { value: string }>();
  for (const type of target?.latestValidSchemaVersion?.explorer?.types ?? []) {
    if ('fields' in type) {
      for (const field of type.fields) {
        notes.set(`${type.name}.${field.name}`, { value: labText.requests(field.usage.total) });
      }
    }
  }
  return notes;
}

type Saved = {
  name: string;
  collectionId: string;
  operationId?: string;
  query: string;
  variables: string;
};

/**
 * Saves an operation into a collection, over the one it came from when it has an id. Answers with
 * the operation's id, or why the API refused.
 */
export function saveLabOperation(
  selector: LabSelector,
  { name, collectionId, operationId, query, variables }: Saved,
): { operationId?: string; refused?: string } {
  const content = { collectionId, name, query, variables: variables || null, headers: null };
  if (operationId) {
    const answer = nectar.mutate(UpdateLabOperationDocument, {
      selector,
      input: { ...content, operationId },
    });
    const result = answer.data?.updateOperationInDocumentCollection;
    return {
      operationId: result?.ok?.operation.id,
      refused: answer.errors?.[0]?.message ?? result?.error?.message,
    };
  }
  const answer = nectar.mutate(CreateLabOperationDocument, { selector, input: content });
  const result = answer.data?.createOperationInDocumentCollection;
  return {
    operationId: result?.ok?.operation.id,
    refused: answer.errors?.[0]?.message ?? result?.error?.message,
  };
}
