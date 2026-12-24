import { graphql } from '../__generated__';

/** What a project's Settings page shows and what the viewer may change there. */
export const ProjectSettingsDocument = graphql(`
  query ProjectSettings($organizationSlug: String!, $projectSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      hasGitHubIntegration
      projectBySlug(projectSlug: $projectSlug) {
        id
        slug
        isProjectNameInGitHubCheckEnabled
        viewerCanModifySettings
        viewerCanDelete
        targets {
          edges {
            node {
              id
              slug
            }
          }
        }
      }
    }
  }
`);

export const UpdateProjectSlugDocument = graphql(`
  mutation UpdateProjectSlug($input: UpdateProjectSlugInput!) {
    updateProjectSlug(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UseProjectNameInChecksDocument = graphql(`
  mutation UseProjectNameInChecks($input: ProjectSelectorInput!) {
    enableProjectNameInGithubCheck(input: $input) {
      id
      isProjectNameInGitHubCheckEnabled
    }
  }
`);

export const DeleteProjectDocument = graphql(`
  mutation DeleteProject($input: DeleteProjectInput!) {
    deleteProject(input: $input) {
      error {
        message
      }
    }
  }
`);
