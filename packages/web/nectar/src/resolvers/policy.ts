import type { Resolvers, SchemaPolicyInput } from '../__generated__/types';
import { can } from '../answer/can';
import { policyOf, setPolicy } from '../world/policy';
import { policyRules } from '../world/policy-rules';
import { slugOf } from '../world/slugs';
import { ago } from '../world/time';
import type { PolicyRule } from '../world/types';

const definition = (name: string) => policyRules.find(rule => rule.name === name);

const refused = (message: string, code: string | null = null) => ({
  ok: null,
  error: { __typename: 'UpdateSchemaPolicyResultError' as const, message, code },
});

const missing = (permission: string) =>
  refused(`Missing permission for performing '${permission}' on resource`);

// The policy service refuses a rule it does not have. A rule's options are not checked here.
function read(policy: SchemaPolicyInput): PolicyRule[] | string {
  const unknown = policy.rules.filter(rule => !definition(rule.ruleId)).map(rule => rule.ruleId);
  if (unknown.length > 0) {
    return `Unrecognized key${unknown.length > 1 ? 's' : ''}: ${unknown.map(name => `"${name}"`).join(', ')}`;
  }
  // A rule given twice counts once, as the last one says.
  const rules = new Map<string, PolicyRule>();
  for (const rule of policy.rules) {
    rules.set(rule.ruleId, {
      rule: rule.ruleId,
      severity: rule.severity,
      options: (rule.configuration ?? undefined) as PolicyRule['options'],
    });
  }
  return [...rules.values()];
}

export const policyResolvers: Resolvers = {
  Query: {
    schemaPolicyRules: () => [...policyRules],
  },
  Organization: {
    schemaPolicy: organization => policyOf(organization),
  },
  Project: {
    schemaPolicy: project => policyOf(project),
    parentSchemaPolicy: project => policyOf(project.organization),
    viewerCanModifySchemaPolicy: (project, _args, { world }) =>
      can(world, project.organization, 'schemaLinting:modifyProjectRules'),
  },
  SchemaPolicy: {
    updatedAt: (policy, _args, { now }) => ago(now, policy.updated),
    rules: policy =>
      policy.rules.flatMap(rule => {
        const found = definition(rule.rule);
        return found
          ? [{ rule: found, severity: rule.severity, configuration: rule.options ?? null }]
          : [];
      }),
  },
  SchemaPolicyRule: {
    id: rule => rule.name,
    configJsonSchema: rule => rule.schema,
    documentationUrl: rule => rule.url ?? null,
  },
  Mutation: {
    updateSchemaPolicyForOrganization: (_, { selector, policy, allowOverrides }, { world }) => {
      const organization = world.organization({ slug: selector.organizationSlug });
      if (!organization) {
        return refused('Organization not found');
      }
      const rules = read(policy);
      if (typeof rules === 'string') {
        return refused(rules, 'VALIDATION_ERROR');
      }
      if (!can(world, organization, 'schemaLinting:modifyOrganizationRules')) {
        return missing('schemaLinting:modifyOrganizationRules');
      }
      return {
        ok: {
          updatedPolicy: setPolicy(organization, rules, allowOverrides),
          organization,
          project: null,
        },
        error: null,
      };
    },
    updateSchemaPolicyForProject: (_, { selector, policy }, { world }) => {
      const organization = world.organization({ slug: selector.organizationSlug });
      const project =
        organization &&
        world.projectsOf(organization).find(one => slugOf(one) === selector.projectSlug);
      if (!organization || !project) {
        return refused('Project not found');
      }
      if (policyOf(organization)?.allowOverrides === false) {
        return refused(
          'Organization policy does not allow overrides for schema policy at the project level.',
        );
      }
      const rules = read(policy);
      if (typeof rules === 'string') {
        return refused(rules, 'VALIDATION_ERROR');
      }
      if (!can(world, organization, 'schemaLinting:modifyProjectRules')) {
        return missing('schemaLinting:modifyProjectRules');
      }
      return {
        ok: { updatedPolicy: setPolicy(project, rules), organization: null, project },
        error: null,
      };
    },
  },
};
