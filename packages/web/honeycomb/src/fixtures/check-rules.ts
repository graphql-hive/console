/** Example content for the Check rules screen. Not shipped. */
import type { BreakingChangeRuleValue } from '../components/blocks/check-rules/breaking-change-rule';

export const checkRulesValue: BreakingChangeRuleValue = {
  formula: 'percentage',
  percentage: '0',
  requestCount: '1',
  period: '7',
  targets: ['production', 'staging'],
  excludedClients: ['admin-app'],
  excludedDeployments: [],
};

const option = (value: string) => ({ value, label: value });

export const checkRulesTargets = ['production', 'staging', 'development'].map(option);
export const checkRulesClients = ['admin-app', 'web', 'ios', 'android', 'partner-portal'].map(
  option,
);
export const checkRulesDeployments = ['web@4.12.0', 'web@4.11.2', 'ios@2.8.1', 'android@2.8.0'].map(
  option,
);

/** The kinds of dangerous change, as Figma lists them. */
export const dangerousChangeTypes = [
  'DIRECTIVE_ARGUMENT_DEFAULT_VALUE_CHANGED',
  'DIRECTIVE_REPEATABLE_REMOVED',
  'DIRECTIVE_USAGE_<KIND>_ADDED',
  'DIRECTIVE_USAGE_<KIND>_REMOVED',
  'ENUM_VALUE_ADDED',
  'FIELD_ARGUMENT_ADDED',
  'FIELD_ARGUMENT_DEFAULT_CHANGED',
  'INPUT_FIELD_ADDED',
  'INPUT_FIELD_DEFAULT_VALUE_CHANGED',
  'OBJECT_TYPE_INTERFACE_ADDED',
  'UNION_MEMBER_ADDED',
];

export const dangerousChangeSelected = [
  'FIELD_ARGUMENT_ADDED',
  'INPUT_FIELD_ADDED',
  'UNION_MEMBER_ADDED',
];

/** The wording of Figma's Check rules page. */
export const checkRulesPage = {
  overline: 'Checks',
  title: 'Rules',
  lede: 'What a check on production looks at, and what makes it fail.',
  upgrade: {
    text: 'production doesn’t compose on Composition 2 yet. It moves to the new version on 15 Jan 2027.',
    action: 'See report',
    fails: (target: string, version: string, moves?: string) =>
      `${target} doesn’t compose on ${version} yet.${moves ? ` It moves to the new version on ${moves}.` : ''}`,
  },
  viewOnly:
    'You can see these rules but not change them. Ask someone who can modify this target’s settings.',
  composition: {
    title: 'Composition',
    link: 'Project composition',
    rows: (pinned: boolean) => [
      {
        label: 'Composes on',
        version: '0.27.1',
        text: pinned
          ? 'Composition 1, pinned until 14 Feb 2027'
          : 'Composition 1, the project default',
      },
      { label: 'Next version', version: '0.27.3', text: 'Composition 2, warns on every check' },
    ],
    composesOn: 'Composes on',
    nextVersion: 'Next version',
    followsProject: (version: string) => `${version}, the project default`,
    pinnedTo: (version: string, until?: string) =>
      until ? `${version}, pinned until ${until}` : `${version}, pinned`,
    nextWarns: (version: string) => `${version}, warns on every check`,
  },
  breaking: {
    title: 'Breaking changes',
    enabled: 'Let unused breaking changes pass',
    enabledHelp:
      'A breaking change counts as safe when real traffic doesn’t use it. Hive calls this conditional breaking changes.',
    formula: 'Breaks when it affects more than',
    formulas: { percentage: 'Percent of traffic', requestCount: 'Total operations' },
    threshold: { percentage: 'Percent', requestCount: 'Operations' },
    period: 'In the past, days',
    targets: 'Count usage in these targets',
    excludedClients: 'Allow breaking these clients',
    excludedDeployments: 'Allow breaking these app deployments',
    none: 'None',
  },
  dangerous: {
    title: 'Dangerous changes',
    enabled: 'Fail on dangerous changes',
    enabledHelp:
      'They don’t break the schema but can surprise clients. A dangerous change then needs an approval.',
    failAll: 'Fail on all of them',
    types: 'Kinds of dangerous change',
  },
  dangerousNotice:
    'Use a context ID on checks first. Approvals carry over between checks only when they share one.',
  approval: {
    title: 'Approval',
    enabled: 'Let authors approve their own failed checks',
    enabledHelp:
      'Off: someone else has to approve. On: an author with permission to approve checks can approve their own.',
  },
  elsewhere: {
    title: 'Also part of a check',
    columns: { rule: 'Rule', now: 'Now', setIn: 'Set in' },
    policy: { rule: 'Schema policy', now: '12 rules, 3 fail the check', link: 'Project policy' },
    contracts: { rule: 'Contracts', now: '3, checked every time', link: 'Contracts' },
    baseSchema: { rule: 'Base schema', now: 'Merged before each check', link: 'Base Schema' },
  },
  save: 'Save',
  status: {
    saved: 'All changes saved',
    unsaved: 'Unsaved changes',
    // Figma draws no save under way and no field errors.
    saving: 'Saving…',
    invalid: 'Fix the fields above to save',
  },
  errors: {
    percentage: 'From 0 to 100.',
    requestCount: 'A whole number, 1 or more.',
    period: 'A whole number of days, 1 or more.',
    targets: 'Pick at least one target.',
  },
  toasts: {
    saved: 'Rules saved',
    on: (rule: string) => `${rule}: on`,
    off: (rule: string) => `${rule}: off`,
  },
  notes: [
    {
      title: 'How a check decides',
      body: 'It composes the proposed schema, compares it with the latest version, then applies these rules. Each check keeps the usage rule it ran with.',
      link: { children: 'How checks work', href: 'https://example.com/docs/schema-checks' },
    },
    {
      title: 'Percent of traffic',
      body: '0% means one request is enough. 10% means more than a tenth of all operations in the period.',
    },
    {
      title: 'Which targets to count',
      body: 'On a development target, count only production to allow changes that break nothing but development clients. On production, add staging to protect clients that only run there.',
    },
  ] as { title: string; body: string; link?: { children: string; href: string } }[],
  pinnedNote: { title: 'Pinned', body: 'production stays on Composition 1 until 14 Feb 2027.' },
  // Figma draws no failed load and no missing permission.
  failed: 'The rules couldn’t be loaded. Nothing was changed.',
  retry: 'Retry',
  noAccess: {
    title: 'Check rules',
    message:
      'Seeing a target’s check rules needs the permission to view schema checks. Ask an organization admin.',
  },
};
