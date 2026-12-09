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
  useInherited: 'Use the-guild’s',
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

/** Figma's Project policy: the organization's rules, one of them overridden here. */
export function projectPolicyRules(values: PolicyValues): PolicyRule[] {
  return [
    {
      ...common(values, 'require-deprecation-reason'),
      description: 'Every @deprecated gives a reason.',
      inherited: { tone: 'danger', label: 'Error' },
      note: 'Overridden here. the-guild sets this to Error.',
    },
    {
      ...common(values, 'no-unreachable-types'),
      description: 'Every type can be reached from a root type.',
      inherited: { tone: 'warning', label: 'Warning' },
      note: 'Overridden here. the-guild sets this to Warning.',
    },
  ];
}
