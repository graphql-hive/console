import type { PolicyRuleOption } from '../components/forms/policy-table/policy-rule-options';
import type { PolicyRule, PolicyTableLabels } from '../components/forms/policy-table/policy-table';

export const policyTableLabels: PolicyTableLabels = {
  table: 'Schema policy rules',
  columns: {
    enabled: 'On',
    rule: 'Rule',
    options: 'Options',
    severity: 'Severity',
    action: 'Actions',
  },
  off: 'Off',
  options: 'Options',
  override: 'Override',
  useInherited: 'Use acme’s',
  enable: name => `Turn on ${name}`,
  severityOf: name => `Severity of ${name}`,
  remove: value => `Remove ${value}`,
};

export const policySeverities = [
  { value: 'off', label: 'Off' },
  { value: 'warning', label: 'Warning' },
  { value: 'error', label: 'Error' },
];

const kinds = [
  'DirectiveDefinition',
  'EnumTypeDefinition',
  'EnumValueDefinition',
  'FieldDefinition',
  'InputObjectTypeDefinition',
  'InputValueDefinition',
  'InterfaceTypeDefinition',
  'ObjectTypeDefinition',
  'ScalarTypeDefinition',
  'UnionTypeDefinition',
];

const namingCases = ['camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'];

/** What the preview holds: every value a rule or an option can have, by key. */
export type PolicyValues = Record<string, unknown>;

export const policyDefaults: PolicyValues = {
  'require-description.state': 'on',
  'require-description.severity': 'warning',
  'require-description.open': true,
  'require-description.checked': ['types', 'rootField'],
  'description-style.state': 'on',
  'description-style.severity': 'error',
  'description-style.style': 'block',
  'require-deprecation-date.state': 'on',
  'require-deprecation-date.severity': 'warning',
  'require-deprecation-date.argumentName': 'deletionDate',
  'alphabetize.state': 'off',
  'alphabetize.severity': 'warning',
  'alphabetize.fields': ['ObjectTypeDefinition', 'InterfaceTypeDefinition'],
  'alphabetize.groups': ['id', '*', 'createdAt'],
  'alphabetize.definitions': false,
  'naming-convention.state': 'on',
  'naming-convention.severity': 'error',
  'naming-convention.json':
    '{\n  "types": "PascalCase",\n  "FieldDefinition": "camelcase",\n  "EnumValueDefinition": "UPPER_CASE"\n}',
  'require-deprecation-reason.state': 'inherited',
  'require-deprecation-reason.severity': 'warning',
  'no-unreachable-types.state': 'overridden',
  'no-unreachable-types.severity': 'off',
};

type Set = (key: string, value: unknown) => void;

function listOf(values: PolicyValues, key: string): string[] {
  return values[key] as string[];
}

function common(values: PolicyValues, id: string) {
  return {
    id,
    name: id,
    state: values[`${id}.state`] as PolicyRule['state'],
    severity: values[`${id}.severity`] as string,
    optionsOpen: !!values[`${id}.open`],
  };
}

function list(
  values: PolicyValues,
  set: Set,
  key: string,
  name: string,
  placeholder: string,
  choices?: string[],
): PolicyRuleOption {
  return {
    kind: 'list',
    name,
    placeholder,
    choices,
    values: listOf(values, key),
    onAdd: value => set(key, [...listOf(values, key), value]),
    onRemove: value =>
      set(
        key,
        listOf(values, key).filter(other => other !== value),
      ),
  };
}

/** Figma's Organization policy: rules this page turns on, one of each kind of options. */
export function organizationPolicyRules(values: PolicyValues, set: Set): PolicyRule[] {
  const checked = listOf(values, 'require-description.checked');
  return [
    {
      ...common(values, 'require-description'),
      description: 'Types and fields have a description.',
      options: [
        {
          kind: 'checkboxes',
          items: ['types', 'rootField', ...kinds].map(name => ({
            name,
            checked: checked.includes(name),
          })),
          onCheckedChange: (name, on) =>
            set(
              'require-description.checked',
              on ? [...checked, name] : checked.filter(other => other !== name),
            ),
        },
      ],
    },
    {
      ...common(values, 'description-style'),
      description: 'Descriptions are written one way: as a block or inline.',
      options: [
        {
          kind: 'choice',
          name: 'style',
          value: values['description-style.style'] as string,
          choices: ['block', 'inline'],
          onValueChange: value => set('description-style.style', value),
        },
      ],
    },
    {
      ...common(values, 'require-deprecation-date'),
      description: 'Every @deprecated says when the field goes away.',
      options: [
        {
          kind: 'text',
          name: 'argumentName',
          value: values['require-deprecation-date.argumentName'] as string,
          onValueChange: value => set('require-deprecation-date.argumentName', value),
        },
      ],
    },
    {
      ...common(values, 'alphabetize'),
      description: 'Fields, values and arguments are in alphabetical order.',
      options: [
        list(values, set, 'alphabetize.fields', 'fields', 'Choose kinds', kinds),
        list(values, set, 'alphabetize.groups', 'groups', 'Type a name and press Enter'),
        {
          kind: 'flag',
          name: 'definitions',
          checked: !!values['alphabetize.definitions'],
          onCheckedChange: on => set('alphabetize.definitions', on),
        },
      ],
    },
    {
      ...common(values, 'naming-convention'),
      description: 'Names follow one style for each kind of definition.',
      options: [
        {
          kind: 'json',
          name: 'naming-convention',
          value: values['naming-convention.json'] as string,
          onValueChange: value => set('naming-convention.json', value),
          schema: {
            type: 'object',
            additionalProperties: {
              enum: namingCases,
              errorMessage: `Not a style. Use ${namingCases.slice(0, -1).join(', ')} or ${namingCases.at(-1)}.`,
            },
          },
        },
      ],
    },
  ];
}

const available: [name: string, description: string][] = [
  ['deprecate-with-reason', 'Every @deprecated says what to use instead.'],
  ['input-name', 'A mutation takes one argument, named input.'],
  ['no-case-insensitive-enum-values-duplicates', 'No two values of an enum differ only by case.'],
  ['no-duplicate-fields', 'A type, a selection or an argument list names each field once.'],
  ['no-hashtag-description', 'Descriptions are written as strings, not as # comments.'],
  ['no-root-type', 'A root type the graph does not use is not defined.'],
  ['no-scalar-result-type-on-mutation', 'A mutation returns an object type, not a scalar.'],
  ['no-typename-prefix', 'A field does not repeat the name of its type.'],
  ['relay-arguments', 'A connection field takes first and after, or last and before.'],
  ['relay-connection-types', 'A connection type has edges and pageInfo.'],
  ['relay-edge-types', 'An edge type has a node and a cursor.'],
  ['relay-page-info', 'PageInfo has the four fields Relay expects.'],
  [
    'require-field-of-type-query-in-mutation-result',
    'A mutation result has a field of type Query.',
  ],
  ['require-nullable-fields-with-oneof', 'Every field of a @oneOf input is nullable.'],
  ['require-nullable-result-in-root', 'A root field returns a nullable type.'],
  ['strict-id-in-types', 'Every object type has one unique id field.'],
  ['unique-enum-value-names', 'No enum value shares its name with a type.'],
];

// The first sentence of the API's description of a rule, for one Figma has no wording for.
const firstSentence = (text: string) => `${text.split(/\.\s|\n/)[0]!.replace(/\.$/, '')}.`;

/**
 * The rest of the rules an organization can turn on. None has options. A screen that asked the
 * API passes the rules it offers, which keep Figma's wording where it has some.
 */
export function organizationPolicyAvailable(
  values: PolicyValues,
  offered?: ReadonlyArray<{ name: string; description: string }>,
): PolicyRule[] {
  const rules: ReadonlyArray<readonly [string, string]> = offered
    ? offered.map(rule => [
        rule.name,
        available.find(([name]) => name === rule.name)?.[1] ?? firstSentence(rule.description),
      ])
    : available;
  return rules.map(([name, description]) => ({
    id: name,
    name,
    description,
    state: (values[`${name}.state`] as PolicyRule['state'] | undefined) ?? 'off',
    severity: (values[`${name}.severity`] as string | undefined) ?? 'warning',
  }));
}

/** How many of the naming-convention styles are not styles, for the page's status line. */
export function namingConventionErrors(json: string): number {
  try {
    return Object.values(JSON.parse(json) as Record<string, unknown>).filter(
      value => !namingCases.includes(value as string),
    ).length;
  } catch {
    return 1;
  }
}

/** The wording of Figma's organization Policy page around the tables. */
export const policyPage = {
  overline: 'acme',
  title: 'Policy',
  lede: 'Rules for how schemas are written, checked in every project of acme.',
  summary: (on: number, fail: number, warn: number) =>
    `${on} ${on === 1 ? 'rule' : 'rules'} on. ${fail} ${fail === 1 ? 'fails' : 'fail'} a check, ${warn} ${warn === 1 ? 'warns' : 'warn'}.`,
  saved: 'All changes saved',
  unsaved: 'Unsaved changes',
  fix: (errors: number) => `Fix ${errors} ${errors === 1 ? 'error' : 'errors'} to save`,
  save: 'Save',
  savedToast: 'Policy saved',
  viewOnly:
    'You can see this policy but not change it. Ask someone who can modify the organization’s policy.',
  override: {
    title: 'Let projects override these rules',
    description:
      'A project can change a rule’s severity, turn it off or add its own. Off: every project uses exactly these rules.',
  },
  on: 'On',
  available: 'Available',
  // Figma draws neither a loading nor a couldn't-load state for Policy: stand-ins.
  error: 'Couldn’t load the policy.',
  retry: 'Retry',
};

const inheritedRules: [name: string, description: string, severity: 'error' | 'warning'][] = [
  ['naming-convention', 'Names follow the conventions you set.', 'error'],
  ['no-unreachable-types', 'Every type can be reached from a root field.', 'error'],
  ['require-deprecation-reason', 'Every @deprecated gives a reason.', 'error'],
  ['require-description', 'Types and fields have a description.', 'warning'],
];

const severityLabel = { error: 'Error', warning: 'Warning' } as const;
const severityTone = { error: 'danger', warning: 'warning' } as const;

const ownRules: [name: string, description: string][] = [
  ['alphabetize', 'Fields, values and arguments are in alphabetical order.'],
  ['description-style', 'Descriptions all use block or all use inline style.'],
  ['input-name', 'Mutation inputs are called input and typed MutationNameInput.'],
  ['no-case-insensitive-enum-values-duplicates', 'No enum values that differ only in case.'],
  ['no-hashtag-description', 'Descriptions don’t use #.'],
  ['no-typename-prefix', 'Field names don’t repeat the type’s name.'],
  ['require-deprecation-date', 'Every @deprecated gives a removal date.'],
  ['strict-id-in-types', 'Output types have one unique identifier.'],
  ['no-root-type', 'Mutation or Subscription isn’t used.'],
  ['no-scalar-result-type-on-mutation', 'Mutations don’t return scalars.'],
  ['relay-arguments', 'Connection arguments follow the Relay spec.'],
  ['relay-connection-types', 'Connection types follow the Relay spec.'],
  ['relay-edge-types', 'Edge types follow the Relay spec.'],
  ['relay-page-info', 'PageInfo follows the Relay spec.'],
  ['require-field-of-type-query-in-mutation-result', 'Mutation results include a Query field.'],
  ['require-nullable-fields-with-oneof', 'Fields are nullable with @oneOf.'],
  ['require-nullable-result-in-root', 'Root fields are nullable.'],
  ['require-type-pattern-with-oneof', '@oneOf types have ok and error.'],
];

/** What Figma's Project policy starts with: four rules from acme and eight of its own, all warnings. */
export const projectPolicyDefaults: PolicyValues = {
  ...policyDefaults,
  ...Object.fromEntries(
    inheritedRules.flatMap(([name, , severity]) => [
      [`${name}.state`, 'inherited'],
      [`${name}.severity`, severity],
    ]),
  ),
  ...Object.fromEntries(
    ownRules.flatMap(([name], index) => [
      [`${name}.state`, index < 8 ? 'on' : 'off'],
      [`${name}.severity`, 'warning'],
    ]),
  ),
  'require-description.open': false,
};

/** The severity acme gives a rule, for going back to it. */
export const inheritedSeverity = Object.fromEntries(
  inheritedRules.map(([name, , severity]) => [name, severity]),
);

/** The rules of a project's page when a screen has asked for them: the organization's and the rest. */
export type ProjectPolicyAsked = {
  organization: string;
  inherited: ReadonlyArray<{ name: string; description: string; severity: 'error' | 'warning' }>;
  own: ReadonlyArray<{ name: string; description: string }>;
};

const worded = (name: string, description: string) =>
  [...inheritedRules, ...ownRules, ...available].find(([known]) => known === name)?.[1] ??
  firstSentence(description);

/**
 * Figma's Project policy: acme's rules, which a project can override, and the project's own. A
 * screen that asked the API passes its rules, which keep Figma's wording where it has some.
 */
export function projectPolicyRules(
  values: PolicyValues,
  set: Set,
  asked?: ProjectPolicyAsked,
): { inherited: PolicyRule[]; own: PolicyRule[] } {
  const withOptions = new Map(organizationPolicyRules(values, set).map(rule => [rule.id, rule]));
  const organization = asked?.organization ?? 'acme';
  const inherited: ReadonlyArray<readonly [string, string, 'error' | 'warning']> = asked
    ? asked.inherited.map(rule => [rule.name, worded(rule.name, rule.description), rule.severity])
    : inheritedRules;
  const own: ReadonlyArray<readonly [string, string]> = asked
    ? asked.own.map(rule => [rule.name, worded(rule.name, rule.description)])
    : ownRules;
  return {
    inherited: inherited.map(([name, description, severity]) => ({
      id: name,
      name,
      description,
      state: values[`${name}.state`] as PolicyRule['state'],
      severity: values[`${name}.severity`] as string,
      inherited: { tone: severityTone[severity], label: severityLabel[severity] },
      note: `Overridden here. ${organization} sets this to ${severityLabel[severity]}.`,
    })),
    own: own.map(([name, description]) => ({
      id: name,
      name,
      description,
      state: values[`${name}.state`] as PolicyRule['state'],
      severity: values[`${name}.severity`] as string,
      options: withOptions.get(name)?.options,
      optionsOpen: !!values[`${name}.open`],
    })),
  };
}

/** The wording of Figma's Project policy page around the tables. */
export const projectPolicyPage = {
  overline: 'Project',
  title: 'Policy',
  lede: 'Rules for how schemas are written, checked in every target of storefront-api.',
  ledeFor: (project: string) =>
    `Rules for how schemas are written, checked in every target of ${project}.`,
  inherited: 'From acme',
  inheritedFrom: (organization: string) => `From ${organization}`,
  lockedBy: (organization: string) =>
    `${organization} sets every rule. Projects can’t override or add rules. Ask someone who can modify the organization’s policy.`,
  own: 'Added by this project',
  available: 'Available',
  // The permission's title is the API's: organization-member-permissions.ts.
  viewOnly:
    'You can see this policy but not change it. Ask someone who can modify this project’s policy.',
  locked:
    'acme sets every rule. Projects can’t override or add rules. Ask someone who can modify the organization’s policy.',
};
