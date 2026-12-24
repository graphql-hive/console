import { graphql } from '../__generated__';
import type { ProjectCompositionQuery } from '../__generated__/graphql';
import { compositionStatusWords as words, type CompositionTargetSeed } from '../composition';
import { timeWords } from '../labels';
import { dayLabel, timeOf } from './format';

/** How a project composes: its method, the versions on offer, and where each target stands. */
export const ProjectCompositionDocument = graphql(`
  query ProjectComposition($organizationSlug: String!, $projectSlug: String!) {
    compositionVersions {
      id
      name
      build
      cliVersion
    }
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        slug
        type
        viewerCanModifySettings
        isNativeFederationEnabled
        externalSchemaComposition {
          endpoint
        }
        compositionVersion {
          id
          name
          build
        }
        nextCompositionVersion {
          id
          name
          build
          defaultFrom
        }
        targets {
          edges {
            node {
              id
              slug
              viewerCanModifySettings
              composition {
                lastComposedAt
                version {
                  id
                  name
                }
                pinnedVersion {
                  id
                  name
                }
                upgradeReport {
                  id
                  status
                  errors {
                    message
                  }
                  contracts {
                    status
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

export const SetProjectCompositionVersionDocument = graphql(`
  mutation SetProjectCompositionVersion($input: UpdateProjectCompositionVersionInput!) {
    updateProjectCompositionVersion(input: $input) {
      error {
        message
      }
    }
  }
`);

export const SetTargetCompositionVersionDocument = graphql(`
  mutation SetTargetCompositionVersion($input: UpdateTargetCompositionVersionInput!) {
    updateTargetCompositionVersion(input: $input) {
      error {
        message
      }
    }
  }
`);

export const RunUpgradeReportDocument = graphql(`
  mutation RunUpgradeReport($input: RunCompositionUpgradeReportInput!) {
    runCompositionUpgradeReport(input: $input) {
      error {
        message
      }
    }
  }
`);

export type ProjectComposition = NonNullable<
  NonNullable<ProjectCompositionQuery['organizationBySlug']>['projectBySlug']
>;

/** A target as the Targets block lists it, with what the screen needs to act on it. */
type LiveCompositionTarget = CompositionTargetSeed & {
  /** The version it is set to, when it doesn't follow the project. */
  pinnedId?: string;
  mayChange: boolean;
};

/**
 * The targets as the Composition page lists them. While a newer version is out, a target not on
 * it shows how it would do there; otherwise the column says when it last composed.
 */
export function toCompositionTargets(
  project: ProjectComposition | null | undefined,
  followsProject: string,
  now: Date,
): LiveCompositionTarget[] {
  const next = project?.nextCompositionVersion;
  return (project?.targets.edges ?? []).flatMap(({ node: target }) => {
    const composition = target.composition;
    if (!composition) {
      return [];
    }
    const report = composition.upgradeReport;
    const waiting = next && composition.version.id !== next.id ? report : undefined;
    const failingContracts =
      waiting?.contracts.filter(contract => contract.status === 'FAILS').length ?? 0;
    const composed = composition.lastComposedAt;
    const status: CompositionTargetSeed['status'] = !composed
      ? { tone: 'neutral', label: words.noSchema }
      : !waiting
        ? next
          ? { tone: 'success', label: words.ready }
          : {
              tone: 'success',
              label:
                dayLabel(composed, now) === timeWords.today
                  ? timeWords.todayAt(timeOf(composed))
                  : dayLabel(composed, now),
            }
        : waiting.status === 'FAILS'
          ? { tone: 'danger', label: words.fails(waiting.errors.length) }
          : waiting.status === 'CONTRACT_FAILS'
            ? {
                tone: 'warning',
                label: words.contractsFail(failingContracts),
              }
            : waiting.status === 'READY'
              ? { tone: 'success', label: words.ready }
              : waiting.status === 'NO_SCHEMA'
                ? { tone: 'neutral', label: words.noSchema }
                : { tone: 'neutral', label: words.notTried };
    return [
      {
        id: target.slug,
        name: target.slug,
        composesOn: composition.version.name,
        status,
        setting: composition.pinnedVersion?.name ?? followsProject,
        pinnedId: composition.pinnedVersion?.id,
        mayChange: target.viewerCanModifySettings,
        errors:
          waiting?.status === 'FAILS'
            ? waiting.errors.map(error => ({ message: error.message }))
            : undefined,
        untried: waiting?.status === 'NOT_TRIED',
        changes: waiting?.contracts.some(contract => contract.status === 'CHANGED'),
      },
    ];
  });
}
