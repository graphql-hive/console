import { graphql } from '../__generated__';

/** A target's base schema, and whether the viewer may change it. */
export const BaseSchemaDocument = graphql(`
  query BaseSchema($organizationSlug: String!, $projectSlug: String!, $targetSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          baseSchema
          viewerCanModifySettings
        }
      }
    }
  }
`);

export const UpdateBaseSchemaDocument = graphql(`
  mutation UpdateBaseSchema($input: UpdateBaseSchemaInput!) {
    updateBaseSchema(input: $input) {
      error {
        message
      }
    }
  }
`);
