import { graphql } from '../__generated__';
import type { ProjectOverviewQuery } from '../__generated__/graphql';
import type { ProjectTarget } from '../../components/blocks/project-targets/project-targets';
import { addressOf } from '../address';
import { formatCompact } from '../charts';
import { nectar } from '../nectar';
import { projectOverviewWords } from '../project-overview';
import { timeAgo } from './format';

/** A project's targets with what each serves, a period's requests and its latest check. */
export const ProjectOverviewDocument = graphql(`
  query ProjectOverview(
    $organizationSlug: String!
    $projectSlug: String!
    $period: DateRangeInput!
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      projectBySlug(projectSlug: $projectSlug) {
        id
        slug
        type
        viewerCanCreateTarget
        targets {
          edges {
            node {
              id
              slug
              latestSchemaVersion {
                id
                date
                meta {
                  author
                  commit
                }
                schemas {
                  edges {
                    cursor
                  }
                }
              }
              totalRequests(period: $period)
              requestsOverTime(period: $period, resolution: 28) {
                date
                value
              }
              schemaChecks(first: 1) {
                edges {
                  node {
                    __typename
                    id
                    createdAt
                    ... on SuccessfulSchemaCheck {
                      isApproved
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`);

export const CreateTargetDocument = graphql(`
  mutation CreateTarget($input: CreateTargetInput!) {
    createTarget(input: $input) {
      ok {
        createdTarget {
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

/** Creates a target in a project. Answers with why the slug was refused, if it was. */
export function createTarget(organizationSlug: string, projectSlug: string, slug: string) {
  const answer = nectar.mutate(CreateTargetDocument, {
    input: { project: { bySelector: { organizationSlug, projectSlug } }, slug },
  });
  const error = answer.data?.createTarget.error;
  return answer.errors?.[0]?.message ?? error?.inputErrors.slug ?? error?.message;
}

type Project = NonNullable<
  NonNullable<ProjectOverviewQuery['organizationBySlug']>['projectBySlug']
>;
type Check = Project['targets']['edges'][number]['node']['schemaChecks']['edges'][number]['node'];

/** The kind of project the page's wording is written for. */
export const projectKindOf = {
  FEDERATION: 'federation',
  SINGLE: 'monolith',
  STITCHING: 'stitching',
} as const;

const month = 30 * 24 * 3_600_000;

const checkOf = (check: Check | undefined, now: Date): ProjectTarget['check'] =>
  !check
    ? projectOverviewWords.checks.never
    : now.getTime() - new Date(check.createdAt).getTime() > month
      ? projectOverviewWords.checks.quiet
      : check.__typename === 'FailedSchemaCheck'
        ? projectOverviewWords.checks.failed
        : check.isApproved
          ? projectOverviewWords.checks.approved
          : projectOverviewWords.checks.passed;

/** The targets as the Targets block lists them, by the latest publish, unpublished ones last. */
export function toProjectTargets(
  data: ProjectOverviewQuery | undefined,
  now: Date,
): ProjectTarget[] {
  const organization = data?.organizationBySlug;
  const project = organization?.projectBySlug;
  if (!organization || !project) {
    return [];
  }
  return project.targets.edges
    .map(({ node }) => node)
    .sort(
      (a, b) =>
        new Date(b.latestSchemaVersion?.date ?? 0).getTime() -
        new Date(a.latestSchemaVersion?.date ?? 0).getTime(),
    )
    .map(target => {
      const version = target.latestSchemaVersion;
      const author = version?.meta?.author?.split(' ')[0];
      return {
        id: target.slug,
        name: target.slug,
        href: addressOf({
          organization: organization.slug,
          project: project.slug,
          target: target.slug,
        }),
        version: version ? (version.meta?.commit ?? version.id).slice(0, 7) : undefined,
        published: version
          ? projectOverviewWords.published(timeAgo(version.date, now), author)
          : undefined,
        units: version && project.type !== 'SINGLE' ? version.schemas.edges.length : undefined,
        requests: formatCompact(target.totalRequests),
        trend: target.totalRequests > 0 ? target.requestsOverTime.map(point => point.value) : [],
        check: checkOf(target.schemaChecks.edges[0]?.node, now),
      };
    });
}
