import { graphql } from '../__generated__';
import type {
  OrganizationPolicyQuery,
  ProjectPolicyQuery,
  SchemaPolicyInput,
} from '../__generated__/graphql';
import { policyDefaults, type PolicyValues } from '../policy';

/** An organization's schema policy, every rule there is, and whether the viewer may change it. */
export const OrganizationPolicyDocument = graphql(`
  query OrganizationPolicy($organizationSlug: String!) {
    schemaPolicyRules {
      id
      description
    }
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      viewerCanModifySchemaPolicy
      schemaPolicy {
        id
        allowOverrides
        rules {
          severity
          configuration
          rule {
            id
          }
        }
      }
    }
  }
`);

export const UpdateOrganizationPolicyDocument = graphql(`
  mutation UpdateOrganizationPolicy(
    $selector: OrganizationSelectorInput!
    $policy: SchemaPolicyInput!
    $allowOverrides: Boolean!
  ) {
    updateSchemaPolicyForOrganization(
      selector: $selector
      policy: $policy
      allowOverrides: $allowOverrides
    ) {
      error {
        message
      }
    }
  }
`);

type Options = Record<string, unknown>;

// The rules whose options the page draws, each read from and written to the API's configuration.
const options: Record<
  string,
  { read: (id: string, config: Options) => PolicyValues; write: (values: PolicyValues) => Options }
> = {
  'require-description': {
    read: (id, config) => ({
      [`${id}.checked`]: Object.keys(config).filter(key => config[key] === true),
    }),
    write: values =>
      Object.fromEntries(
        (values['require-description.checked'] as string[]).map(name => [name, true]),
      ),
  },
  'description-style': {
    read: (id, config) => ({ [`${id}.style`]: config.style }),
    write: values => ({ style: values['description-style.style'] }),
  },
  'require-deprecation-date': {
    read: (id, config) => ({ [`${id}.argumentName`]: config.argumentName }),
    write: values => ({ argumentName: values['require-deprecation-date.argumentName'] }),
  },
  alphabetize: {
    read: (id, config) => ({
      [`${id}.fields`]: config.fields ?? [],
      [`${id}.groups`]: config.groups ?? [],
      [`${id}.definitions`]: config.definitions === true,
    }),
    write: values => ({
      fields: values['alphabetize.fields'],
      groups: values['alphabetize.groups'],
      definitions: values['alphabetize.definitions'],
    }),
  },
  'naming-convention': {
    read: (id, config) => ({ [`${id}.json`]: JSON.stringify(config, null, 2) }),
    write: values => JSON.parse(String(values['naming-convention.json'])) as Options,
  },
};

/** The names of the rules with drawn options, which the page lists first. */
export const rulesWithOptions = Object.keys(options);

/** Every rule the API has besides those, as the page's Available block offers them. */
export const toOfferedRules = (data: OrganizationPolicyQuery | undefined) =>
  (data?.schemaPolicyRules ?? [])
    .filter(rule => !rulesWithOptions.includes(rule.id))
    .map(rule => ({ name: rule.id, description: rule.description }));

/** The policy as the page holds it: each rule's state, severity and options by key. */
export function toPolicyValues(data: OrganizationPolicyQuery | undefined): PolicyValues {
  const policy = data?.organizationBySlug?.schemaPolicy;
  const values: PolicyValues = { ...policyDefaults, 'projects-override': policy?.allowOverrides };
  for (const key of Object.keys(values)) {
    if (key.endsWith('.state')) {
      values[key] = 'off';
    } else if (key.endsWith('.open')) {
      values[key] = false;
    }
  }
  for (const { rule, severity, configuration } of policy?.rules ?? []) {
    values[`${rule.id}.state`] = severity === 'OFF' ? 'off' : 'on';
    values[`${rule.id}.severity`] = severity === 'ERROR' ? 'error' : 'warning';
    if (configuration && options[rule.id]) {
      Object.assign(values, options[rule.id]!.read(rule.id, configuration as Options));
    }
  }
  return values;
}

/** The rules that are on, as the API takes a policy. */
export const toPolicyInput = (values: PolicyValues): SchemaPolicyInput => ({
  rules: Object.keys(values)
    .filter(key => key.endsWith('.state') && values[key] === 'on')
    .map(key => key.slice(0, -'.state'.length))
    .filter(id => values[`${id}.severity`] !== 'off')
    .map(id => ({
      ruleId: id,
      severity: values[`${id}.severity`] === 'error' ? 'ERROR' : 'WARNING',
      configuration: options[id]?.write(values) ?? null,
    })),
});

/** A project's own rules and its organization's, every rule there is, and what the viewer may do. */
export const ProjectPolicyDocument = graphql(`
  query ProjectPolicy($organizationSlug: String!, $projectSlug: String!) {
    schemaPolicyRules {
      id
      description
    }
    organizationBySlug(organizationSlug: $organizationSlug) {
      id
      slug
      projectBySlug(projectSlug: $projectSlug) {
        id
        slug
        viewerCanModifySchemaPolicy
        schemaPolicy {
          id
          rules {
            severity
            configuration
            rule {
              id
            }
          }
        }
        parentSchemaPolicy {
          id
          allowOverrides
          rules {
            severity
            configuration
            rule {
              id
            }
          }
        }
      }
    }
  }
`);

export const UpdateProjectPolicyDocument = graphql(`
  mutation UpdateProjectPolicy($selector: ProjectSelectorInput!, $policy: SchemaPolicyInput!) {
    updateSchemaPolicyForProject(selector: $selector, policy: $policy) {
      error {
        message
      }
    }
  }
`);

const level = (severity: string) =>
  severity === 'ERROR' ? ('error' as const) : ('warning' as const);

/**
 * A project's policy as its page holds it. The organization's rules are inherited until the
 * project has the same rule itself, which overrides it; every other rule is the project's own.
 */
export function toProjectPolicy(data: ProjectPolicyQuery | undefined) {
  const project = data?.organizationBySlug?.projectBySlug;
  const parent = (project?.parentSchemaPolicy?.rules ?? []).filter(one => one.severity !== 'OFF');
  const mine = project?.schemaPolicy?.rules ?? [];
  const described = new Map((data?.schemaPolicyRules ?? []).map(rule => [rule.id, rule]));
  const inherited = parent.map(one => ({
    name: one.rule.id,
    description: described.get(one.rule.id)?.description ?? '',
    severity: level(one.severity),
  }));
  const own = (data?.schemaPolicyRules ?? [])
    .filter(rule => !parent.some(one => one.rule.id === rule.id))
    .map(rule => ({ name: rule.id, description: rule.description }));
  const values: PolicyValues = { ...policyDefaults };
  for (const key of Object.keys(values)) {
    if (key.endsWith('.state')) {
      values[key] = 'off';
    } else if (key.endsWith('.open')) {
      values[key] = false;
    }
  }
  // What the organization gave a rule it set, which an override keeps unless the page draws it.
  const given: Record<string, unknown> = {};
  for (const { rule, severity, configuration } of parent) {
    values[`${rule.id}.state`] = 'inherited';
    values[`${rule.id}.severity`] = level(severity);
    given[rule.id] = configuration ?? null;
  }
  for (const { rule, severity, configuration } of mine) {
    const overrides = parent.some(one => one.rule.id === rule.id);
    values[`${rule.id}.state`] = overrides ? 'overridden' : severity === 'OFF' ? 'off' : 'on';
    values[`${rule.id}.severity`] = severity === 'OFF' ? 'off' : level(severity);
    if (overrides) {
      given[rule.id] = configuration ?? given[rule.id];
    } else if (configuration && options[rule.id]) {
      Object.assign(values, options[rule.id]!.read(rule.id, configuration as Options));
    }
  }
  return {
    found: project != null,
    organization: data?.organizationBySlug?.slug ?? '',
    values,
    inherited,
    own,
    given,
    severities: Object.fromEntries(inherited.map(rule => [rule.name, rule.severity])),
    locked: project?.parentSchemaPolicy?.allowOverrides === false,
    viewOnly: project?.viewerCanModifySchemaPolicy === false,
  };
}

/** The project's overrides and its own rules that are on, as the API takes a policy. */
export const toProjectPolicyInput = (
  values: PolicyValues,
  given: Record<string, unknown>,
): SchemaPolicyInput => ({
  rules: Object.keys(values)
    .filter(key => key.endsWith('.state'))
    .map(key => key.slice(0, -'.state'.length))
    .flatMap(id => {
      const state = values[`${id}.state`];
      const severity = values[`${id}.severity`];
      if (state !== 'overridden' && (state !== 'on' || severity === 'off')) {
        return [];
      }
      return [
        {
          ruleId: id,
          severity:
            severity === 'error'
              ? ('ERROR' as const)
              : severity === 'off'
                ? ('OFF' as const)
                : ('WARNING' as const),
          configuration:
            state === 'overridden' ? (given[id] ?? null) : (options[id]?.write(values) ?? null),
        },
      ];
    }),
});
