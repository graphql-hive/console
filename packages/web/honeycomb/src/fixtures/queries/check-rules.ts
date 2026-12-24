import { graphql } from '../__generated__';
import type { CheckRulesQuery, DangerousChangeType } from '../__generated__/graphql';
import type { BreakingChangeRuleValue } from '../../components/blocks/check-rules/breaking-change-rule';
import { dangerousChangeTypes, checkRulesPage as words } from '../check-rules';
import { longDateOf } from './format';

/** Everything that decides a check on one target, and what its fields offer. */
export const CheckRulesDocument = graphql(`
  query CheckRules($target: TargetReferenceInput!, $week: DateRangeInput!) {
    target(reference: $target) {
      id
      slug
      viewerCanModifySettings
      allowSchemaCheckSelfApproval
      failDiffOnDangerousChange
      failAllDangerousChanges
      failDangerousChangeTypes
      conditionalBreakingChangeConfiguration {
        isEnabled
        breakingChangeFormula
        percentage
        requestCount
        period
        excludedClients
        excludedAppDeployments
        targets {
          id
          slug
        }
      }
      composition {
        version {
          id
          name
          build
        }
        pinnedVersion {
          id
        }
        pinnedUntil
        movesAt
        upgradeReport {
          id
          status
        }
      }
      project {
        id
        slug
        type
        nextCompositionVersion {
          id
          name
          build
        }
        targets {
          edges {
            node {
              id
              slug
            }
          }
        }
      }
      operationsStats(period: $week) {
        clients {
          edges {
            node {
              name
            }
          }
        }
      }
      appDeployments(first: 20) {
        edges {
          node {
            id
            name
            version
          }
        }
      }
    }
  }
`);

export const UpdateBreakingChangeRuleDocument = graphql(`
  mutation UpdateBreakingChangeRule(
    $input: UpdateTargetConditionalBreakingChangeConfigurationInput!
  ) {
    updateTargetConditionalBreakingChangeConfiguration(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateDangerousChangeRuleDocument = graphql(`
  mutation UpdateDangerousChangeRule($input: UpdateTargetDangerousChangeClassificationInput!) {
    updateTargetDangerousChangeClassification(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateFailingDangerousChangesDocument = graphql(`
  mutation UpdateFailingDangerousChanges($input: UpdateTargetFailingDangerousChangesInput!) {
    updateTargetFailingDangerousChanges(input: $input) {
      error {
        message
      }
    }
  }
`);

export const UpdateSelfApprovalDocument = graphql(`
  mutation UpdateSelfApproval($input: UpdateTargetSchemaCheckSelfApprovalInput!) {
    updateTargetSchemaCheckSelfApproval(input: $input) {
      error {
        message
      }
    }
  }
`);

type CheckRulesTarget = NonNullable<CheckRulesQuery['target']>;

const option = (value: string) => ({ value, label: value });

/** The usage rule's fields as the form holds them, with targets by slug. */
export const toRuleValue = (target: CheckRulesTarget): BreakingChangeRuleValue => {
  const rule = target.conditionalBreakingChangeConfiguration;
  return {
    formula: rule.breakingChangeFormula === 'PERCENTAGE' ? 'percentage' : 'requestCount',
    percentage: String(rule.percentage),
    requestCount: String(rule.requestCount),
    period: String(rule.period),
    targets: rule.targets.map(one => one.slug),
    excludedClients: [...rule.excludedClients],
    excludedDeployments: [...rule.excludedAppDeployments],
  };
};

/** The form's fields as the API takes them. */
export const toRuleInput = (target: CheckRulesTarget, value: BreakingChangeRuleValue) => ({
  breakingChangeFormula:
    value.formula === 'percentage' ? ('PERCENTAGE' as const) : ('REQUEST_COUNT' as const),
  percentage: Number(value.percentage),
  requestCount: Number(value.requestCount),
  period: Number(value.period),
  targetIds: target.project.targets.edges
    .filter(edge => value.targets.includes(edge.node.slug))
    .map(edge => edge.node.id),
  excludedClients: [...value.excludedClients],
  excludedAppDeployments: [...value.excludedDeployments],
});

/** What the usage rule's pickers offer: the project's targets, recent clients and deployments. */
export const toRuleOptions = (target: CheckRulesTarget) => ({
  targets: target.project.targets.edges.map(edge => option(edge.node.slug)),
  clients: [
    ...new Set([
      ...(target.operationsStats.clients.edges ?? []).map(edge => edge.node.name),
      ...target.conditionalBreakingChangeConfiguration.excludedClients,
    ]),
  ].map(option),
  deployments: (target.appDeployments?.edges ?? []).map(edge =>
    option(`${edge.node.name}@${edge.node.version}`),
  ),
});

// Figma lists the directive usage kinds as two rows; the API has one type for each place.
const listed = (type: string) =>
  type.startsWith('DIRECTIVE_USAGE_')
    ? `DIRECTIVE_USAGE_<KIND>_${type.endsWith('_ADDED') ? 'ADDED' : 'REMOVED'}`
    : type;

/** The API's failing kinds as the rows Figma lists. */
export const toListedKinds = (types: readonly string[]) => [
  ...new Set(types.map(listed).filter(type => dangerousChangeTypes.includes(type))),
];

const places = [
  'ARGUMENT',
  'ARGUMENT_DEFINITION',
  'ENUM',
  'FIELD',
  'FIELD_DEFINITION',
  'INPUT_FIELD_DEFINITION',
  'OBJECT',
  'SCALAR',
  'SCHEMA',
  'UNION_MEMBER',
] as const;
const directiveKinds: DangerousChangeType[] = places.flatMap(place => [
  `DIRECTIVE_USAGE_${place}_ADDED` as const,
  `DIRECTIVE_USAGE_${place}_REMOVED` as const,
]);

/** The ticked rows as the API's kinds. */
export const toFailingTypes = (selected: readonly string[]): DangerousChangeType[] => [
  ...directiveKinds.filter(type => selected.includes(listed(type))),
  ...(selected.filter(type => !type.includes('<')) as DangerousChangeType[]),
];

type Target = NonNullable<CheckRulesQuery['target']>;

const failsOn = (target: Target) =>
  target.composition?.upgradeReport?.status === 'FAILS' ||
  target.composition?.upgradeReport?.status === 'CONTRACT_FAILS';

/** What the target composes on and what comes next. None unless Hive composes the project. */
export function toCompositionRows(target: Target) {
  const composition = target.composition;
  if (!composition) {
    return undefined;
  }
  const { version } = composition;
  const next = target.project.nextCompositionVersion;
  return [
    {
      label: words.composition.composesOn,
      version: version.build,
      text: composition.pinnedVersion
        ? words.composition.pinnedTo(
            version.name,
            composition.pinnedUntil ? longDateOf(composition.pinnedUntil) : undefined,
          )
        : words.composition.followsProject(version.name),
    },
    ...(next && next.id !== version.id
      ? [
          {
            label: words.composition.nextVersion,
            version: next.build,
            text: failsOn(target) ? words.composition.nextWarns(next.name) : next.name,
          },
        ]
      : []),
  ];
}

/** The warning that the target does not compose on the next version, while that is so. */
export function toUpgradeWarning(target: Target): string | undefined {
  const next = target.project.nextCompositionVersion;
  const moves = target.composition?.movesAt ?? target.composition?.pinnedUntil;
  return next && failsOn(target)
    ? words.upgrade.fails(target.slug, next.name, moves ? longDateOf(moves) : undefined)
    : undefined;
}
