import { graphql } from '../__generated__';
import type { UpgradeReportQuery } from '../__generated__/graphql';

/** Every target's report on how it composes on the next composition version. */
export const UpgradeReportDocument = graphql(`
  query UpgradeReport($organizationSlug: String!, $projectSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        slug
        targets {
          edges {
            node {
              id
              slug
              viewerCanModifySettings
              composition {
                version {
                  id
                  name
                }
                upgradeReport {
                  id
                  status
                  ranAt
                  durationMs
                  isOutOfDate
                  supergraphChanged
                  supergraphBefore
                  supergraphAfter
                  from {
                    id
                    name
                  }
                  to {
                    id
                    name
                    build
                    changes
                    defaultFrom
                  }
                  schemaVersion {
                    id
                    meta {
                      commit
                    }
                  }
                  errors {
                    message
                  }
                  contracts {
                    status
                    contract {
                      id
                      contractName
                    }
                    errors {
                      message
                    }
                    changes {
                      coordinate
                      change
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

type Target = NonNullable<
  NonNullable<UpgradeReportQuery['organizationBySlug']>['projectBySlug']
>['targets']['edges'][number]['node'];

export type UpgradeReportTarget = Target & {
  composition: NonNullable<Target['composition']> & {
    upgradeReport: NonNullable<NonNullable<Target['composition']>['upgradeReport']>;
  };
};

/** The targets that have a report, in the project's order. */
export const toReportTargets = (data: UpgradeReportQuery | undefined): UpgradeReportTarget[] =>
  (data?.organizationBySlug?.projectBySlug?.targets.edges ?? []).flatMap(({ node }) =>
    node.composition?.upgradeReport ? [node as UpgradeReportTarget] : [],
  );
