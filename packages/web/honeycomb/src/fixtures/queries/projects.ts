import { graphql } from '../__generated__';
import type { OrganizationProjectsQuery } from '../__generated__/graphql';
import type { OrganizationProject } from '../../components/blocks/organization-projects/organization-projects';
import { addressOf } from '../address';
import { formatCompact } from '../charts';

/** An organization's projects with a period's requests and schema versions, for the Projects page. */
export const OrganizationProjectsDocument = graphql(`
  query OrganizationProjects($organizationSlug: String!, $period: DateRangeInput!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      viewerCanCreateProject
      projects {
        edges {
          node {
            id
            slug
            type
            targets {
              edges {
                node {
                  id
                }
              }
            }
            totalRequests(period: $period)
            requestsOverTime(period: $period, resolution: 28) {
              date
              value
            }
            schemaVersionsCount(period: $period)
          }
        }
      }
    }
  }
`);

export const CreateProjectDocument = graphql(`
  mutation CreateProject($input: CreateProjectInput!) {
    createProject(input: $input) {
      ok {
        createdProject {
          id
          slug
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

const types = { FEDERATION: 'Federation', SINGLE: 'Monolith', STITCHING: 'Schema stitching' };

/** The form's project types as the API names them. */
export const projectTypeOf = {
  federation: 'FEDERATION',
  monolith: 'SINGLE',
  stitching: 'STITCHING',
} as const;

/** The projects as the Projects block lists them. A project with no requests has no trend to draw. */
export const toOrganizationProjects = (
  data: OrganizationProjectsQuery | undefined,
): OrganizationProject[] =>
  (data?.organizationBySlug?.projects.edges ?? []).map(({ node: project }) => ({
    id: project.slug,
    name: project.slug,
    href: addressOf({
      organization: data?.organizationBySlug?.slug ?? '',
      project: project.slug,
    }),
    type: types[project.type],
    targets: project.targets.edges.length,
    requests: formatCompact(project.totalRequests),
    trend: project.totalRequests > 0 ? project.requestsOverTime.map(point => point.value) : [],
    schemaVersions: project.schemaVersionsCount,
  }));
