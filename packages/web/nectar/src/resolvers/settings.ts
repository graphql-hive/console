import { parse } from 'graphql';
import type { Resolvers } from '../__generated__/types';
import { allowed, can, noAccess } from '../answer/can';
import { projectBy, targetBy } from '../answer/find';
import { reservedSlugs, slugProblem } from '../answer/slug';
import { schemaAlertsOf } from '../world/alerts';
import { forgetVersions } from '../world/composition';
import { record } from '../world/events';
import { approve, checkBy, historyOf } from '../world/history';
import { idOf, nextOf } from '../world/ids';
import { dropPinsOf, renameWithPins } from '../world/pins';
import type { Permission } from '../world/roles';
import {
  addRegistryToken,
  contractsOf,
  projectSettingsOf,
  registryTokensOf,
  settingsOf,
} from '../world/settings';
import { rename, slugOf } from '../world/slugs';
import { ago } from '../world/time';
import { tokensOf } from '../world/tokens';
import { retentionDays, trafficOf } from '../world/traffic';
import type { ProjectNode, TargetNode, World } from '../world/world';

const day = 86_400_000;

const refused = (message: string) => ({ ok: null, error: { message } });

const settings = (world: World, target: TargetNode) =>
  settingsOf(target, world.targetsOf(target.project));

const selectorOf = (target: TargetNode) => ({
  organizationSlug: slugOf(target.project.organization),
  projectSlug: slugOf(target.project),
  targetSlug: slugOf(target),
});

// The API answers a target it cannot find as it does one the viewer may not touch.
function targetToChange(
  world: World,
  reference: Parameters<typeof targetBy>[1],
  permission: Permission = 'target:modifySettings',
): TargetNode {
  const target = targetBy(world, reference);
  if (!target) {
    throw noAccess(permission);
  }
  allowed(world, target, permission);
  return target;
}

function projectToChange(
  world: World,
  reference: Parameters<typeof projectBy>[1],
  permission: Permission,
): ProjectNode {
  const project = projectBy(world, reference);
  if (!project) {
    throw noAccess(permission);
  }
  allowed(world, project, permission);
  return project;
}

function keepOnly<Item>(list: Item[], keep: (item: Item) => boolean): void {
  for (let index = list.length - 1; index >= 0; index--) {
    if (!keep(list[index] as Item)) {
      list.splice(index, 1);
    }
  }
}

// What names a target is read before it goes, so a session that already looked ends up where one
// that looks afterwards does.
function forgetTarget(world: World, target: TargetNode): void {
  const siblings = world.targetsOf(target.project);
  dropPinsOf(world, target);
  keepOnly(schemaAlertsOf(target.project, siblings), alert => alert.target !== target);
  for (const sibling of siblings) {
    const { conditional } = settingsOf(sibling, siblings);
    conditional.targets = conditional.targets.filter(one => one !== target);
  }
}

const isUrl = (text: string) => URL.canParse(text);

const contractNameProblem = (name: string) =>
  name.length > 64
    ? 'Contract name must be at most 64 characters long'
    : name.length < 2
      ? 'Contract name must be at least 2 characters long'
      : !/^[a-zA-Z0-9_-]+$/.test(name)
        ? "Can only contain letters, numbers, '_', and '-'"
        : name === 'default'
          ? "The contract name 'default' is reserved"
          : null;

export const settingsResolvers: Resolvers = {
  Query: {
    tokens: (_, { selector }, { world, now }) => {
      const target = targetBy(world, { bySelector: selector });
      const nodes = target ? registryTokensOf(target, now) : [];
      return { nodes, total: nodes.length };
    },
    latestValidVersion: (_, { target: reference }, { world }) => {
      const target = reference && targetBy(world, reference);
      return (target && historyOf(target).versions.find(version => version.composed.sdl)) ?? null;
    },
    hasCollectedOperations: (_, { selector }, { world, now }) => {
      const target = targetBy(world, { bySelector: selector });
      if (!target) {
        return false;
      }
      const from = now.getTime() - retentionDays[target.project.organization.data.plan] * day;
      return trafficOf(target, now).requests(() => true, from, now.getTime()) > 0;
    },
    testExternalSchemaComposition: (_, { selector }, { world }) => {
      const project = projectToChange(world, { bySelector: selector }, 'project:modifySettings');
      // Nothing answers at the endpoint, so the test always passes.
      return { ok: project, error: null };
    },
  },
  Project: {
    viewerCanCreateTarget: (project, _args, { world }) => can(world, project, 'target:create'),
    viewerCanDelete: (project, _args, { world }) => can(world, project, 'project:delete'),
    viewerCanModifySettings: (project, _args, { world }) =>
      can(world, project, 'project:modifySettings'),
    isNativeFederationEnabled: project =>
      project.data.type === 'FEDERATION' && projectSettingsOf(project).composition === 'native',
    externalSchemaComposition: project => {
      const { composition } = projectSettingsOf(project);
      return typeof composition === 'object' ? { endpoint: composition.endpoint } : null;
    },
    nativeFederationCompatibility: (project, _args, { world }) => ({
      status:
        project.data.type !== 'FEDERATION'
          ? 'NOT_APPLICABLE'
          : world.targetsOf(project).some(target => historyOf(target).versions.length > 0)
            ? 'COMPATIBLE'
            : 'UNKNOWN',
      results: [],
    }),
    experimental_nativeCompositionPerTarget: () => false,
    isProjectNameInGitHubCheckEnabled: project => projectSettingsOf(project).nameInGitHubCheck,
  },
  Target: {
    graphqlEndpointUrl: (target, _args, { world }) => settings(world, target).graphqlEndpointUrl,
    failDiffOnDangerousChange: (target, _args, { world }) =>
      settings(world, target).failDiffOnDangerousChange,
    failAllDangerousChanges: (target, _args, { world }) =>
      settings(world, target).failAllDangerousChanges,
    failDangerousChangeTypes: (target, _args, { world }) =>
      settings(world, target).failDangerousChangeTypes as never,
    allowSchemaCheckSelfApproval: (target, _args, { world }) =>
      settings(world, target).allowSchemaCheckSelfApproval,
    conditionalBreakingChangeConfiguration: (target, _args, { world }) =>
      settings(world, target).conditional,
    experimental_forcedLegacySchemaComposition: (target, _args, { world }) =>
      settings(world, target).forcedLegacyComposition,
    // Nectar's usage always says which fields were asked for.
    fieldLevelMetricsDisplayState: () => 'ON',
    schemaVersionsCount: (target, { period }, { now }) => {
      const { versions } = historyOf(target);
      if (!period) {
        return versions.length;
      }
      const [from, to] = [new Date(period.from).getTime(), new Date(period.to).getTime()];
      return versions.filter(version => {
        const at = new Date(ago(now, version.publish.ago)).getTime();
        return at >= from && at <= to;
      }).length;
    },
    tokens: (target, _args, { now }) => {
      const nodes = registryTokensOf(target, now);
      return { nodes, total: nodes.length };
    },
    viewerCanAccessSettings: (target, _args, { world }) =>
      (
        ['target:modifySettings', 'cdnAccessToken:modify', 'targetAccessToken:modify'] as const
      ).some(permission => can(world, target, permission)),
    viewerCanModifySettings: (target, _args, { world }) =>
      can(world, target, 'target:modifySettings'),
    viewerCanModifyTargetAccessToken: (target, _args, { world }) =>
      can(world, target, 'targetAccessToken:modify'),
    viewerCanDelete: (target, _args, { world }) => can(world, target, 'target:delete'),
  },
  Contract: {
    viewerCanDeleteContract: (contract, _args, { world }) =>
      can(world, contract.target, 'target:modifySettings'),
  },
  Mutation: {
    createTarget: (_, { input }, { world, now }) => {
      const project = projectToChange(world, input.project, 'target:create');
      const { slug } = input;
      if (reservedSlugs.includes(slug)) {
        return {
          ok: null,
          error: { message: 'Slug is reserved', inputErrors: { slug: 'Slug is reserved' } },
        };
      }
      const problem = slugProblem('Target', slug);
      if (problem) {
        return {
          ok: null,
          error: { message: 'Check your input.', inputErrors: { slug: problem } },
        };
      }
      if (world.targetsOf(project).some(one => slugOf(one) === slug)) {
        return {
          ok: null,
          error: { message: 'Target slug is already taken', inputErrors: { slug: null } },
        };
      }
      const createdTarget = world.addTarget(project, { slug, created: {} });
      record(world, project.organization, now, {
        type: 'TARGET_CREATED',
        project,
        target: createdTarget,
        metadata: { projectId: project.id, targetId: createdTarget.id, targetSlug: slug },
      });
      return { ok: { selector: selectorOf(createdTarget), createdTarget }, error: null };
    },
    deleteTarget: (_, { input }, { world, now }) => {
      const target = targetToChange(world, input.target, 'target:delete');
      forgetTarget(world, target);
      world.removeTarget(target);
      record(world, target.project.organization, now, {
        type: 'TARGET_DELETED',
        project: target.project,
        metadata: {
          projectId: target.project.id,
          targetId: target.id,
          targetSlug: slugOf(target),
        },
      });
      return { ok: { deletedTargetId: target.id }, error: null };
    },
    updateTargetSlug: (_, { input }, { world }) => {
      const target = targetToChange(world, input.target);
      const { slug } = input;
      if (reservedSlugs.includes(slug)) {
        return refused('Slug is reserved');
      }
      const problem = slugProblem('Target', slug);
      if (problem) {
        return refused(problem);
      }
      const taken = world
        .targetsOf(target.project)
        .some(one => one !== target && slugOf(one) === slug);
      if (taken) {
        return refused('Target slug is already taken');
      }
      renameWithPins(world, target, () => rename(target, slug));
      return { ok: { selector: selectorOf(target), target }, error: null };
    },
    updateTargetConditionalBreakingChangeConfiguration: (_, { input }, { world }) => {
      const target = targetToChange(world, input.target);
      const sent = input.conditionalBreakingChangeConfiguration;
      const retention = retentionDays[target.project.organization.data.plan];
      const { period, percentage, requestCount, targetIds } = sent;
      const inProject = world.targetsOf(target.project);
      const inputErrors = {
        period:
          period == null
            ? null
            : !Number.isInteger(period)
              ? 'Period must be a whole number of days'
              : period < 1
                ? 'Period must be at least 1 day'
                : period > retention
                  ? `Period must be at most ${retention} days, the data retention period of your organization`
                  : null,
        percentage:
          percentage == null
            ? null
            : percentage < 0
              ? 'Percentage must be at least 0'
              : percentage > 100
                ? 'Percentage must be at most 100'
                : Math.abs(percentage * 100 - Math.round(percentage * 100)) > 1e-9
                  ? 'Percentage can have at most 2 decimal places, e.g. 0.25'
                  : null,
        requestCount:
          requestCount != null && requestCount < 1 ? 'Request count must be at least 1' : null,
        targetIds:
          targetIds == null
            ? null
            : targetIds.length === 0
              ? 'At least one target must be provided'
              : targetIds.some(id => !inProject.some(one => one.id === id))
                ? 'All targets must belong to the same project'
                : null,
      };
      if (Object.values(inputErrors).some(Boolean)) {
        return { ok: null, error: { message: 'Please check your input.', inputErrors } };
      }
      const { conditional } = settings(world, target);
      Object.assign(conditional, {
        isEnabled: sent.isEnabled ?? conditional.isEnabled,
        period: period ?? conditional.period,
        percentage: percentage ?? conditional.percentage,
        requestCount: requestCount ?? conditional.requestCount,
        breakingChangeFormula: sent.breakingChangeFormula ?? conditional.breakingChangeFormula,
        targets: targetIds
          ? inProject.filter(one => targetIds.includes(one.id))
          : conditional.targets,
        // The API keeps the lists it has when it is sent empty ones.
        excludedClients: sent.excludedClients?.length
          ? [...sent.excludedClients]
          : conditional.excludedClients,
        excludedAppDeployments: sent.excludedAppDeployments?.length
          ? [...sent.excludedAppDeployments]
          : conditional.excludedAppDeployments,
      });
      return { ok: { target }, error: null };
    },
    updateTargetGraphQLEndpointUrl: (_, { input }, { world }) => {
      const target = targetToChange(world, input.target);
      const url = input.graphqlEndpointUrl ?? null;
      if (url != null && !isUrl(url)) {
        return refused('Must be a valid URL, e.g. https://api.example.com/graphql');
      }
      if (url != null && url.length > 300) {
        return refused('Must be at most 300 characters long');
      }
      settings(world, target).graphqlEndpointUrl = url;
      return { ok: { target }, error: null };
    },
    updateTargetDangerousChangeClassification: (_, { input }, { world }) => {
      const target = targetToChange(world, input.target);
      settings(world, target).failDiffOnDangerousChange = input.failDiffOnDangerousChange;
      return { ok: { target }, error: null };
    },
    updateTargetFailingDangerousChanges: (_, { input }, { world }) => {
      const target = targetToChange(world, input.target);
      Object.assign(settings(world, target), {
        failAllDangerousChanges: input.all,
        failDangerousChangeTypes: [...input.failingTypes],
      });
      return { ok: { target }, error: null };
    },
    updateTargetSchemaCheckSelfApproval: (_, { input }, { world }) => {
      const target = targetToChange(world, input.target);
      settings(world, target).allowSchemaCheckSelfApproval = input.allowSchemaCheckSelfApproval;
      return { ok: { target }, error: null };
    },
    experimental__updateTargetSchemaComposition: (_, { input }, { world }) => {
      const target = targetToChange(world, { bySelector: input });
      settings(world, target).forcedLegacyComposition = !input.nativeComposition;
      return target;
    },
    updateBaseSchema: (_, { input }, { world }) => {
      if ((input.newBase?.length ?? 0) > 5_000_000) {
        return refused('Base schema must be at most 5,000,000 characters long');
      }
      if (input.newBase?.trim()) {
        try {
          parse(input.newBase);
        } catch (error) {
          return refused(error instanceof Error ? error.message : String(error));
        }
      }
      const updatedTarget = targetToChange(world, { bySelector: input });
      settings(world, updatedTarget).baseSchema = input.newBase ? input.newBase : null;
      return { ok: { updatedTarget }, error: null };
    },
    createToken: (_, { input }, { world, now }) => {
      const problem =
        input.name.length < 2
          ? 'Name must contain at least 2 characters'
          : input.name.length > 50
            ? 'Name must contain at most 50 characters'
            : null;
      if (problem) {
        return refused(problem);
      }
      const target = targetToChange(world, { bySelector: input }, 'targetAccessToken:modify');
      const { token, secret } = addRegistryToken(target, input.name, now);
      return {
        ok: { selector: selectorOf(target), createdToken: token, secret },
        error: null,
      };
    },
    deleteTokens: (_, { input }, { world, now }) => {
      const target = targetToChange(world, { bySelector: input }, 'targetAccessToken:modify');
      const tokens = registryTokensOf(target, now);
      const deletedTokens = tokens
        .filter(one => input.tokenIds.includes(one.id))
        .map(one => one.id);
      tokens.splice(0, tokens.length, ...tokens.filter(one => !deletedTokens.includes(one.id)));
      return { selector: selectorOf(target), deletedTokens };
    },
    createContract: (_, { input }, { world, now }) => {
      const target = targetToChange(world, input.target);
      const contractName = input.contractName.toLowerCase();
      const include = input.includeTags ?? [];
      const exclude = input.excludeTags ?? [];
      const tags =
        include.length === 0 && exclude.length === 0
          ? 'Provide at least one value for either included tags or excluded tags'
          : include.some(tag => exclude.includes(tag))
            ? 'Included and exclude tags must not intersect'
            : null;
      const contracts = contractsOf(target, now);
      const name =
        contractNameProblem(contractName) ??
        (contracts.some(one => one.contractName === contractName)
          ? 'Must be unique across all target contracts.'
          : null);
      if (name || tags) {
        return {
          ok: null,
          error: {
            message: 'Something went wrong.',
            details: { target: null, contractName: name, includeTags: tags, excludeTags: tags },
          },
        };
      }
      const createdContract = {
        id: idOf('contract', target.id, 'made', String(nextOf('settings-contract'))),
        contractName,
        createdAt: now.toISOString(),
        includeTags: input.includeTags ? [...input.includeTags] : null,
        excludeTags: input.excludeTags ? [...input.excludeTags] : null,
        removeUnreachableTypesFromPublicApiSchema: input.removeUnreachableTypesFromPublicApiSchema,
        target,
      };
      contracts.push(createdContract);
      return { ok: { createdContract }, error: null };
    },
    deleteContract: (_, { input }, { world, now }) => {
      const id = input.contract.byId;
      for (const organization of world.organizations) {
        for (const project of world.projectsOf(organization)) {
          for (const target of world.targetsOf(project)) {
            const contracts = contractsOf(target, now);
            const found = contracts.find(one => one.id === id);
            if (found) {
              allowed(world, target, 'target:modifySettings');
              contracts.splice(contracts.indexOf(found), 1);
              return { ok: { deletedContractId: found.id }, error: null };
            }
          }
        }
      }
      return refused('Contract not found.');
    },
    approveFailedSchemaCheck: (_, { input }, { world }) => {
      const target = targetBy(world, { bySelector: input });
      const schemaCheck = target && checkBy(target, input.schemaCheckId);
      if (!target || !schemaCheck) {
        return refused("Schema check doesn't exist.");
      }
      allowed(world, target, 'schemaCheck:approve');
      if (schemaCheck.__typename === 'SuccessfulSchemaCheck') {
        return refused('Schema check is not failed.');
      }
      if (!schemaCheck.composed.sdl) {
        return refused('Schema check has composition errors.');
      }
      if (
        !settings(world, target).allowSchemaCheckSelfApproval &&
        schemaCheck.check.by === world.viewer.key
      ) {
        return refused('The change author cannot approve their own failing schema check.');
      }
      approve(schemaCheck, {
        by: world.viewer.key,
        ago: {},
        comment: input.comment ?? undefined,
      });
      return { ok: { schemaCheck }, error: null };
    },
    updateProjectSlug: (_, { input }, { world }) => {
      const project = projectToChange(world, input.project, 'project:modifySettings');
      const { slug } = input;
      const problem = slugProblem('Project', slug);
      if (problem) {
        return refused(problem);
      }
      if (reservedSlugs.includes(slug)) {
        return refused('Slug is reserved');
      }
      const taken = world
        .projectsOf(project.organization)
        .some(one => one !== project && slugOf(one) === slug);
      if (taken) {
        return refused('Project slug is already taken');
      }
      renameWithPins(world, project, () => rename(project, slug));
      return { ok: { updatedProject: project }, error: null };
    },
    deleteProject: (_, { input }, { world, now }) => {
      const project = projectToChange(world, input.project, 'project:delete');
      for (const target of world.targetsOf(project)) {
        dropPinsOf(world, target);
      }
      dropPinsOf(world, project);
      keepOnly(tokensOf(world, project.organization), token => token.project !== project);
      world.removeProject(project);
      record(world, project.organization, now, {
        type: 'PROJECT_DELETED',
        metadata: { projectId: project.id, projectSlug: slugOf(project) },
      });
      return { ok: { deletedProjectId: project.id }, error: null };
    },
    updateSchemaComposition: (_, { input }, { world }) => {
      const project = projectToChange(world, input.project, 'project:modifySettings');
      const { method } = input;
      const kind = method.native ? 'Native' : method.legacy ? 'Legacy' : 'External';
      const __typename = `UpdateSchemaComposition${kind}Error` as const;
      if (project.data.type !== 'FEDERATION') {
        return {
          ok: null,
          error: {
            __typename,
            message: 'Schema composition is supported only by Federation projects',
          },
        };
      }
      const held = projectSettingsOf(project);
      const wasNative = held.composition === 'native';
      if (method.native) {
        held.composition = 'native';
      } else if (method.legacy) {
        held.composition = 'legacy';
      } else if (method.external) {
        const inputErrors = {
          endpoint: isUrl(method.external.endpoint)
            ? null
            : 'Must be a valid URL, e.g. https://example.com/compose',
          secret: method.external.secret.length > 0 ? null : 'Secret is required',
        };
        if (inputErrors.endpoint || inputErrors.secret) {
          return {
            ok: null,
            error: {
              __typename: 'UpdateSchemaCompositionExternalError' as const,
              message: 'Please check your input.',
              inputErrors,
            },
          };
        }
        held.composition = { endpoint: method.external.endpoint.trim() };
      } else {
        throw new Error('Unexpected input');
      }
      if (wasNative && held.composition !== 'native') {
        forgetVersions(world, project);
      }
      return { ok: { updatedProject: project }, error: null };
    },
    enableProjectNameInGithubCheck: (_, { input }, { world }) => {
      const project = projectToChange(world, { bySelector: input }, 'project:modifySettings');
      projectSettingsOf(project).nameInGitHubCheck = true;
      return project;
    },
  },
};
