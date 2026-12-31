import { graphql } from '../__generated__';
import { nectar } from '../nectar';

export const CreateOrganizationDocument = graphql(`
  mutation CreateOrganization($input: CreateOrganizationInput!) {
    createOrganization(input: $input) {
      ok {
        createdOrganizationPayload {
          organization {
            id
            slug
          }
        }
      }
      error {
        message
        inputErrors {
          slug
        }
      }
    }
  }
`);

/**
 * Creates an organization the signed-in person owns. Answers with what the API said about the
 * slug, or why it refused otherwise, and nothing when it was created.
 */
export function createOrganization(slug: string): { slug?: string; refused?: string } {
  const answer = nectar.mutate(CreateOrganizationDocument, { input: { slug } });
  const error = answer.data?.createOrganization.error;
  const slugError = error?.inputErrors.slug ?? undefined;
  return {
    slug: slugError,
    refused: slugError ? undefined : (answer.errors?.[0]?.message ?? error?.message),
  };
}
