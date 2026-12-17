import { useMemo } from 'react';
import { graphql } from '../__generated__';
import type {
  AppDeploymentProtectionConfigurationInput,
  AppDeploymentQuery,
  TargetAppsQuery,
} from '../__generated__/graphql';
import type { AppRetireRuleValue } from '../../components/blocks/apps/app-retire-rule';
import type { AppDeploymentTimes, AppOperation } from '../app-deployment';
import { appWords, type AppDeploymentRow } from '../apps';
import { timeWords } from '../labels';
import { nectar, useAnswer } from '../nectar';
import { dateOf, dayLabel, timeAgo, timeOf } from './format';

/** A target's app deployments, a page at a time, with whether it has a schema to check them against. */
export const TargetAppsDocument = graphql(`
  query TargetApps(
    $organizationSlug: String!
    $projectSlug: String!
    $targetSlug: String!
    $after: String
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          latestSchemaVersion {
            id
          }
          appDeployments(first: 20, after: $after) {
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                id
                name
                version
                status
                createdAt
                activatedAt
                retiredAt
                lastUsed
                totalDocumentCount
              }
            }
          }
        }
      }
    }
  }
`);

/** When `hive app:retire` lets a deployment on a target go, and whether the viewer may change that. */
export const AppRulesDocument = graphql(`
  query AppRules($organizationSlug: String!, $projectSlug: String!, $targetSlug: String!) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          viewerCanModifySettings
          appDeploymentProtectionConfiguration {
            isEnabled
            ruleLogic
            minDaysInactive
            minDaysSinceCreation
            maxTrafficPercentage
            trafficPeriodDays
          }
        }
      }
    }
  }
`);

export const UpdateAppRulesDocument = graphql(`
  mutation UpdateAppRules($input: UpdateTargetAppDeploymentProtectionConfigurationInput!) {
    updateTargetAppDeploymentProtectionConfiguration(input: $input) {
      error {
        message
      }
    }
  }
`);

/** One deployment, whether it could be retired now, and a page of its operations. */
export const AppDeploymentDocument = graphql(`
  query AppDeployment(
    $organizationSlug: String!
    $projectSlug: String!
    $targetSlug: String!
    $appName: String!
    $appVersion: String!
    $filter: AppDeploymentDocumentsFilterInput
    $after: String
  ) {
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      projectBySlug(projectSlug: $projectSlug) {
        id
        targetBySlug(targetSlug: $targetSlug) {
          id
          appDeployment(appName: $appName, appVersion: $appVersion) {
            id
            name
            version
            status
            createdAt
            activatedAt
            retiredAt
            lastUsed
            totalDocumentCount
            retirement {
              allowed
              blockedBy
              daysSinceCreation
              daysSinceLastUsed
              requiredMinDaysInactive
              requiredMinDaysSinceCreation
            }
            documents(first: 20, filter: $filter, after: $after) {
              pageInfo {
                hasNextPage
                endCursor
              }
              edges {
                node {
                  hash
                  body
                  operationName
                }
              }
            }
          }
        }
      }
    }
  }
`);

type Place = { organizationSlug: string; projectSlug: string; targetSlug: string };
type Target = NonNullable<
  NonNullable<NonNullable<TargetAppsQuery['organizationBySlug']>['projectBySlug']>['targetBySlug']
>;
type Listed = NonNullable<Target['appDeployments']>['edges'][number]['node'];
type Deployment = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<AppDeploymentQuery['organizationBySlug']>['projectBySlug']
    >['targetBySlug']
  >['appDeployment']
>;
type Document = NonNullable<Deployment['documents']>['edges'][number]['node'];

const day = 86_400_000;
const shortDay = (moment: string, now: Date) =>
  dayLabel(moment, now) === timeWords.today ? timeWords.today : dateOf(moment);

const toRow = (deployment: Omit<Listed, 'id'>, now: Date): AppDeploymentRow => {
  const used = deployment.lastUsed;
  const idle = used ? now.getTime() - new Date(used).getTime() : Infinity;
  return {
    id: `${deployment.name}@${deployment.version}`,
    app: deployment.name,
    version: deployment.version,
    status: deployment.status,
    retired: deployment.retiredAt ? dateOf(deployment.retiredAt) : undefined,
    created: shortDay(deployment.createdAt, now),
    published: deployment.activatedAt ? shortDay(deployment.activatedAt, now) : appWords.notYet,
    lastUsed: !used
      ? appWords.never
      : deployment.status === 'retired'
        ? dateOf(used)
        : timeAgo(used, now),
    unused: deployment.status === 'active' && idle > 30 * day,
    operations: deployment.totalDocumentCount,
  };
};

// The API gives 20 at a time, so the rest is asked for page by page until there is no more.
const pages = 100;

/**
 * Every app deployment of a target, newest first, as the Apps table lists them. `target` is
 * undefined when nectar has no such target.
 */
export function useAppDeployments(place: Place): {
  target: Target | undefined;
  rows: AppDeploymentRow[];
} {
  const first = useAnswer(TargetAppsDocument, { ...place, after: null });
  return useMemo(() => {
    const target = first?.organizationBySlug?.projectBySlug?.targetBySlug ?? undefined;
    const nodes = [...(target?.appDeployments?.edges ?? [])].map(edge => edge.node);
    let info = target?.appDeployments?.pageInfo;
    for (let page = 0; info?.hasNextPage && page < pages; page++) {
      const more = nectar.query(TargetAppsDocument, { ...place, after: info.endCursor }).data
        ?.organizationBySlug?.projectBySlug?.targetBySlug?.appDeployments;
      nodes.push(...(more?.edges ?? []).map(edge => edge.node));
      info = more?.pageInfo;
    }
    return { target, rows: nodes.map(node => toRow(node, nectar.now)) };
    // The first page changes whenever anything does, and names the place.
  }, [first]);
}

const kindOf = (body: string): AppOperation['kind'] =>
  /^\s*mutation\b/.test(body) ? 'M' : /^\s*subscription\b/.test(body) ? 'S' : 'Q';

const toOperation = (document: Document): AppOperation => ({
  hash: document.hash,
  kind: kindOf(document.body),
  name: document.operationName ?? appWords.anonymous,
  document: document.body,
  fields: [],
});

const stamp = (moment: string) => `${dateOf(moment)} ${timeOf(moment)}`;
const { daysAgo } = appWords;

function toTimes(deployment: Deployment): AppDeploymentTimes {
  const verdict = deployment.retirement;
  return {
    created: stamp(deployment.createdAt),
    published: deployment.activatedAt ? stamp(deployment.activatedAt) : appWords.notYet,
    lastUsed: deployment.lastUsed ? stamp(deployment.lastUsed) : appWords.never,
    retire: verdict
      ? {
          answer: verdict.allowed ? 'yes' : 'no',
          created:
            verdict.requiredMinDaysSinceCreation == null
              ? daysAgo(verdict.daysSinceCreation)
              : appWords.needs(
                  daysAgo(verdict.daysSinceCreation),
                  verdict.requiredMinDaysSinceCreation,
                ),
          lastUsed:
            verdict.daysSinceLastUsed == null
              ? appWords.neverUsed
              : verdict.requiredMinDaysInactive == null
                ? daysAgo(verdict.daysSinceLastUsed)
                : appWords.needsDays(
                    daysAgo(verdict.daysSinceLastUsed),
                    verdict.requiredMinDaysInactive,
                  ),
          // The API's sentence, after its lead-in, as the reason the page gives.
          refused: verdict.blockedBy
            ?.replace(/^App deployment retirement blocked by protection settings\. /, '')
            .replace(/\.$/, ''),
        }
      : undefined,
  };
}

/**
 * One deployment as its page shows it, with every operation that reads the field asked for.
 * Undefined when the target has no such deployment.
 */
export function useAppDeployment(
  place: Place,
  appName: string,
  appVersion: string,
  field: string,
): { row: AppDeploymentRow; times: AppDeploymentTimes; operations: AppOperation[] } | undefined {
  const coordinate = field.trim();
  const variables = {
    ...place,
    appName,
    appVersion,
    filter: coordinate === '' ? null : { schemaCoordinates: [coordinate] },
  };
  const first = useAnswer(AppDeploymentDocument, { ...variables, after: null });
  return useMemo(() => {
    const deployment = first?.organizationBySlug?.projectBySlug?.targetBySlug?.appDeployment;
    if (!deployment) {
      return undefined;
    }
    const documents = [...(deployment.documents?.edges ?? [])].map(edge => edge.node);
    let info = deployment.documents?.pageInfo;
    for (let page = 0; info?.hasNextPage && page < pages; page++) {
      const more = nectar.query(AppDeploymentDocument, { ...variables, after: info.endCursor }).data
        ?.organizationBySlug?.projectBySlug?.targetBySlug?.appDeployment?.documents;
      documents.push(...(more?.edges ?? []).map(edge => edge.node));
      info = more?.pageInfo;
    }
    return {
      row: toRow(deployment, nectar.now),
      times: toTimes(deployment),
      operations: documents.map(toOperation),
    };
    // The first page changes whenever anything does, and names the deployment and the field.
  }, [first]);
}

/** The target's retire rules as the form holds them, each number as text. */
export const toAppRules = (
  rules:
    | {
        isEnabled: boolean;
        ruleLogic: 'AND' | 'OR';
        minDaysInactive: number;
        minDaysSinceCreation: number;
        maxTrafficPercentage: number;
        trafficPeriodDays: number;
      }
    | undefined,
): AppRetireRuleValue | undefined =>
  rules && {
    enabled: rules.isEnabled,
    logic: rules.ruleLogic === 'AND' ? 'all' : 'any',
    daysInactive: String(rules.minDaysInactive),
    daysSinceCreation: String(rules.minDaysSinceCreation),
    trafficShare: String(rules.maxTrafficPercentage),
    trafficDays: String(rules.trafficPeriodDays),
  };

/** The form's rules as the API takes them. */
export const toAppRulesInput = (
  value: AppRetireRuleValue,
): AppDeploymentProtectionConfigurationInput => ({
  isEnabled: value.enabled,
  ruleLogic: value.logic === 'all' ? 'AND' : 'OR',
  minDaysInactive: Number(value.daysInactive),
  minDaysSinceCreation: Number(value.daysSinceCreation),
  maxTrafficPercentage: Number(value.trafficShare),
  trafficPeriodDays: Number(value.trafficDays),
});
