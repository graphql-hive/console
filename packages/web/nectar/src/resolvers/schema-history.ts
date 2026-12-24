import type {
  FailedSchemaCheckResolvers,
  Resolvers,
  SuccessfulSchemaCheckResolvers,
} from '../__generated__/types';
import { can } from '../answer/can';
import { connection } from '../answer/connection';
import {
  checkBy,
  historyOf,
  revisionOf,
  subgraphDiffsOf,
  type ChangeNode,
  type CheckNode,
  type SubgraphNode,
  type VersionNode,
} from '../world/history';
import { idOf } from '../world/ids';
import { settingsOf } from '../world/settings';
import { ago } from '../world/time';
import {
  formatCount,
  formatPercentage,
  operationHash,
  trafficOf,
  type Atom,
} from '../world/traffic';
import type { Schema } from '../world/types';
import type { TargetNode, World } from '../world/world';

const authorOf = (world: World, by: string) => world.person(by)?.displayName ?? by;

const isBreaking = (change: ChangeNode) => change.change.criticality.level === 'BREAKING';

/** A connection that also has the two fields the API is retiring, which today's app still reads. */
const listed = <Node extends { id: string }>(nodes: readonly Node[]) => ({
  ...connection(nodes),
  nodes: [...nodes],
  total: nodes.length,
  totalCount: nodes.length,
});

const changesOrNone = (changes: readonly ChangeNode[]) =>
  changes.length > 0 ? listed(changes) : null;

const errorsOrNone = (key: string, messages: readonly string[]) =>
  messages.length > 0
    ? listed(messages.map((message, index) => ({ id: idOf('error', key, String(index)), message })))
    : null;

/** What was published, or checked: the one service's SDL, or the monolith's. */
const sourceOf = (schema: Schema, service: string | undefined) =>
  'sdl' in schema ? schema.sdl : (schema.services.find(one => one.name === service)?.sdl ?? null);

const lineOf = (text: string, piece: string) => {
  const at = text.indexOf(piece);
  return at < 0 ? 1 : text.slice(0, at).split('\n').length;
};

const hour = 3_600_000;

/**
 * The usage a breaking change is weighed against: the targets and days of the target's check rule,
 * or the target's own last seven days while the rule is off.
 */
function usageOf(world: World, target: TargetNode, now: Date) {
  const { conditional } = settingsOf(target, world.targetsOf(target.project));
  const ruled = conditional.isEnabled && conditional.targets.length > 0;
  const targets = ruled ? conditional.targets : [target];
  const excluded = ruled ? conditional.excludedClients : [];
  const to = now.getTime();
  const from = to - (ruled ? conditional.period : 7) * 24 * hour;
  const traffics = targets.map(one => ({ target: one, traffic: trafficOf(one, now) }));
  const inTarget = (traffic: (typeof traffics)[number]['traffic'], pick: (atom: Atom) => boolean) =>
    traffic.requests(atom => !excluded.includes(atom.client) && pick(atom), from, to);
  return {
    ruled,
    conditional,
    targets,
    from,
    to,
    atoms: traffics.flatMap(({ traffic }) =>
      traffic.atoms.filter(atom => !excluded.includes(atom.client)),
    ),
    requests: (pick: (atom: Atom) => boolean) =>
      traffics.reduce((sum, { traffic }) => sum + inTarget(traffic, pick), 0),
    inTarget: (one: TargetNode, operation: Atom['operation']) =>
      inTarget(
        traffics.find(held => held.target === one)!.traffic,
        atom => atom.operation === operation,
      ),
    byTarget: (pick: (atom: Atom) => boolean) =>
      traffics.map(one => ({ target: one.target, count: inTarget(one.traffic, pick) })),
  };
}

const metadataTarget = (target: TargetNode) => ({ id: target.id, slug: target.data.slug, target });

const check: SuccessfulSchemaCheckResolvers & FailedSchemaCheckResolvers = {
  createdAt: (node, _args, { now }) => ago(now, node.check.ago),
  serviceName: node => node.check.service ?? null,
  meta: (node, _args, { world }) => ({
    author: authorOf(world, node.check.by),
    commit: node.check.commit,
  }),
  contextId: node => node.check.context ?? null,
  schemaSDL: node => sourceOf(node.schema, node.check.service) ?? '',
  previousSchemaSDL: node =>
    node.against ? sourceOf(node.against.schema, node.check.service) : null,
  schemaVersion: node => node.against ?? null,
  compositeSchemaSDL: node => node.composed.sdl ?? null,
  supergraphSDL: node => node.composed.supergraph ?? null,
  hasSchemaChanges: node => node.changes.length > 0,
  hasSchemaCompositionErrors: node => node.composed.errors.length > 0,
  hasUnapprovedBreakingChanges: node => node.unapproved.length > 0,
  unapprovedBreakingSchemaChangeCount: node => node.unapproved.length,
  schemaChanges: node => changesOrNone(node.changes),
  safeSchemaChanges: node => changesOrNone(node.changes.filter(change => !isBreaking(change))),
  breakingSchemaChanges: (node, { first, offset }) => {
    const breaking = node.changes.filter(isBreaking);
    const from = offset ?? 0;
    return breaking.length > 0
      ? {
          ...listed(breaking.slice(from, first == null ? undefined : from + first)),
          total: breaking.length,
          totalCount: breaking.length,
        }
      : null;
  },
  schemaPolicyWarnings: node => policy(node, 'warning'),
  schemaPolicyErrors: node => policy(node, 'error'),
  baseline: node => {
    const { against } = node;
    const service = node.check.service;
    return {
      sdl: against ? sourceOf(against.schema, service) : null,
      publicSdl: against?.composed.sdl ?? null,
      supergraphSdl: against?.composed.supergraph ?? null,
      compositionErrors:
        against && against.composed.errors.length > 0
          ? against.composed.errors.map(message => ({ message, path: null }))
          : null,
      meta: { commit: against && service ? revisionOf(against, service) : null },
    };
  },
  conditionalBreakingChangeMetadata: (node, _args, { world, now }) => {
    const usage = usageOf(world, node.target, now);
    if (!usage.ruled) {
      return null;
    }
    const total = usage.requests(() => true);
    return {
      period: { from: new Date(usage.from).toISOString(), to: new Date(usage.to).toISOString() },
      settings: {
        retentionInDays: usage.conditional.period,
        percentage: usage.conditional.percentage,
        requestCount: usage.conditional.requestCount,
        breakingChangeFormula: usage.conditional.breakingChangeFormula,
        excludedClientNames: usage.conditional.excludedClients,
        excludedAppDeploymentNames: usage.conditional.excludedAppDeployments,
        targets: usage.targets.map(metadataTarget),
      },
      usage: { totalRequestCount: total, totalRequestCountFormatted: formatCount(total) },
    };
  },
  contractChecks: () => null,
  githubRepository: () => null,
  webUrl: () => null,
};

function policy(node: CheckNode, severity: 'warning' | 'error') {
  const found = node.policy.filter(finding => finding.severity === severity);
  const sdl = sourceOf(node.schema, node.check.service) ?? '';
  return found.length > 0
    ? connection(
        found.map((finding, index) => ({
          id: idOf('policy', node.id, severity, String(index)),
          message: finding.message,
          ruleId: finding.rule,
          start: { line: lineOf(sdl, finding.at), column: 1 },
          end: null,
        })),
      )
    : null;
}

const serviceUrl = (version: VersionNode, service: string) =>
  `https://${service}.${version.target.project.organization.data.slug}.example/graphql`;

const subgraphVersion = (subgraph: SubgraphNode) => ({
  id: subgraph.id,
  serviceName: subgraph.serviceName,
  sdl: subgraph.sdl,
  revision: subgraph.revision,
  url: serviceUrl(subgraph.version, subgraph.serviceName),
});

export const schemaHistoryResolvers: Resolvers = {
  Target: {
    hasSchema: target => historyOf(target).versions.length > 0,
    latestSchemaVersion: target => historyOf(target).versions[0] ?? null,
    latestValidSchemaVersion: target =>
      historyOf(target).versions.find(version => version.composed.sdl) ?? null,
    schemaVersions: (target, page) => connection(historyOf(target).versions, page),
    schemaVersion: (target, { id }) =>
      historyOf(target).versions.find(version => version.id === id) ?? null,
    schemaChecks: (target, { filters, ...page }) =>
      connection(
        historyOf(target).checks.filter(
          check =>
            (!filters?.failed || check.__typename === 'FailedSchemaCheck') &&
            (!filters?.changed || check.changes.length > 0) &&
            (!filters?.serviceName || check.check.service === filters.serviceName),
        ),
        page,
      ),
    schemaCheck: (target, { id }) => checkBy(target, id) ?? null,
    schemaCheckServiceNames: target => {
      const schema = target.project.data.schema;
      return schema && 'services' in schema ? schema.services.map(service => service.name) : null;
    },
    baseSchema: (target, _args, { world }) => {
      const set = settingsOf(target, world.targetsOf(target.project)).baseSchema;
      return set === undefined ? (target.project.data.baseSchema ?? null) : set;
    },
  },
  SchemaVersion: {
    date: (version, _args, { now }) => ago(now, version.publish.ago),
    isValid: version => version.composed.sdl != null,
    valid: version => version.composed.sdl != null,
    isComposable: version => version.composed.sdl != null,
    isFirstComposableVersion: version => version.composed.sdl != null && !version.diffable,
    hasSchemaChanges: version => version.changes.length > 0,
    sdl: version => version.composed.sdl ?? null,
    supergraph: version => version.composed.supergraph ?? null,
    tags: version => {
      const parts =
        'services' in version.schema
          ? version.schema.services.map(service => service.sdl)
          : [version.schema.sdl];
      const tags = parts.flatMap(sdl =>
        [...sdl.matchAll(/@tag\(name: "([^"]+)"\)/g)].map(match => match[1]!),
      );
      return tags.length > 0 ? [...new Set(tags)].sort() : null;
    },
    baseSchema: version => version.target.project.data.baseSchema ?? null,
    previousDiffableSchemaVersion: version => version.diffable ?? null,
    schemaChanges: version => changesOrNone(version.changes),
    safeSchemaChanges: version =>
      changesOrNone(version.changes.filter(change => !isBreaking(change))),
    breakingSchemaChanges: version => changesOrNone(version.changes.filter(isBreaking)),
    schemaCompositionErrors: version => errorsOrNone(version.id, version.composed.errors),
    meta: (version, _args, { world }) => ({
      author: authorOf(world, version.publish.by),
      commit: version.publish.commit,
    }),
    schemas: (version, _args, { now, world }) => {
      const about = {
        author: authorOf(world, version.publish.by),
        commit: version.publish.commit,
        date: ago(now, version.publish.ago),
      };
      return 'sdl' in version.schema
        ? listed([
            {
              __typename: 'SingleSchema' as const,
              id: idOf('schema', version.id),
              source: version.schema.sdl,
              ...about,
            },
          ])
        : listed(
            version.schema.services.map(service => ({
              __typename: 'CompositeSchema' as const,
              id: idOf('schema', version.id, service.name),
              service: service.name,
              source: service.sdl,
              url: serviceUrl(version, service.name),
              ...about,
            })),
          );
    },
    subgraphDiffs: version =>
      subgraphDiffsOf(version)?.map(diff =>
        diff.__typename === 'SubgraphDiffRemoved'
          ? {
              __typename: diff.__typename,
              removedSubgraphVersion: subgraphVersion(diff.removedSubgraphVersion),
            }
          : diff.__typename === 'SubgraphDiffChanged'
            ? {
                __typename: diff.__typename,
                subgraphVersion: subgraphVersion(diff.subgraphVersion),
                previousSubgraphVersion: subgraphVersion(diff.previousSubgraphVersion),
                changes: changesOrNone(diff.changes),
              }
            : {
                __typename: diff.__typename,
                subgraphVersion: subgraphVersion(diff.subgraphVersion),
              },
      ) ?? null,
    origin: version => {
      const { publish } = version;
      const subgraphs = publish.service
        ? [{ name: publish.service, versionId: version.id, revision: publish.commit }]
        : null;
      return publish.removed != null
        ? { __typename: 'SchemaVersionSubgraphRemoveOrigin', removedSubgraphs: subgraphs ?? [] }
        : {
            __typename: 'SchemaVersionPublishOrigin',
            publishedSubgraphs: subgraphs,
            revision: publish.commit,
          };
    },
    log: (version, _args, { now, world }) => {
      const { publish } = version;
      const about = { id: idOf('log', version.id), date: ago(now, publish.ago) };
      return publish.removed != null
        ? {
            __typename: 'DeletedSchemaLog',
            ...about,
            deletedService: publish.service ?? '',
            previousServiceSdl: publish.removed,
          }
        : {
            __typename: 'PushedSchemaLog',
            ...about,
            author: authorOf(world, publish.by),
            commit: publish.commit,
            service: publish.service ?? null,
            serviceSdl: sourceOf(version.schema, publish.service),
            previousServiceSdl: version.previous
              ? sourceOf(version.previous.schema, publish.service)
              : null,
          };
    },
    githubMetadata: () => null,
    contractVersions: () => null,
  },
  SchemaChange: {
    message: node => node.change.message,
    path: node => node.change.path?.split('.') ?? null,
    kind: node => node.change.type as never,
    severityLevel: node =>
      isBreaking(node)
        ? 'BREAKING'
        : node.change.criticality.level === 'DANGEROUS'
          ? 'DANGEROUS'
          : 'SAFE',
    severityReason: node => node.change.criticality.reason ?? null,
    criticality: node =>
      isBreaking(node)
        ? 'Breaking'
        : node.change.criticality.level === 'DANGEROUS'
          ? 'Dangerous'
          : 'Safe',
    criticalityReason: node => node.change.criticality.reason ?? null,
    isUsageTracked: isBreaking,
    isSafeBasedOnUsage: node => isBreaking(node) && node.usedBy.length === 0,
    approval: (node, _args, { now, world }) =>
      node.approval
        ? {
            approvedAt: ago(now, node.approval.ago),
            approvedBy: world.person(node.approval.by) ?? null,
            schemaCheckId: node.approval.check.id,
          }
        : null,
    usageStatistics: (node, _args, { world, now }) => {
      if (node.usedBy.length === 0) {
        return null;
      }
      const usage = usageOf(world, node.target, now);
      const total = usage.requests(() => true);
      const counted = (count: number) => {
        const percentage = total === 0 ? 0 : (count / total) * 100;
        return {
          count,
          countFormatted: formatCount(count),
          percentage,
          percentageFormatted: formatPercentage(percentage),
        };
      };
      const affected = (atom: Atom) => node.usedBy.includes(atom.operation);
      // Where it was seen, for a rule that looks at usage: only the targets with requests.
      const seenIn = (pick: (atom: Atom) => boolean, operations: boolean) =>
        usage.ruled
          ? usage
              .byTarget(pick)
              .filter(one => one.count > 0)
              .sort((a, b) => b.count - a.count)
              .map(one => ({
                target: metadataTarget(one.target),
                ...counted(one.count),
                operationCount: operations
                  ? node.usedBy.filter(operation => usage.inTarget(one.target, operation) > 0)
                      .length
                  : null,
              }))
          : null;
      const clients = [...new Set(usage.atoms.filter(affected).map(atom => atom.client))];
      const byCount = (a: { count: number }, b: { count: number }) => b.count - a.count;
      return {
        schemaCoordinate: node.change.path ?? null,
        affectedTargets: seenIn(affected, true),
        topAffectedOperations: node.usedBy
          .map(operation => ({
            name: operation.name,
            hash: operationHash(operation),
            ...counted(usage.requests(atom => atom.operation === operation)),
            affectedTargets: seenIn(atom => atom.operation === operation, false),
          }))
          .sort(byCount),
        topAffectedClients: clients
          .map(name => ({
            name,
            ...counted(usage.requests(atom => affected(atom) && atom.client === name)),
          }))
          .sort(byCount),
      };
    },
    affectedAppDeployments: () => null,
    meta: () => null,
  },
  SuccessfulSchemaCheck: {
    ...check,
    isApproved: node => node.changes.some(change => change.approval),
    approvedBy: (node, _args, { world }) =>
      node.check.approved ? (world.person(node.check.approved.by) ?? null) : null,
    approvalComment: node => node.check.approved?.comment ?? null,
    cliApprovalMetadata: () => null,
  },
  FailedSchemaCheck: {
    ...check,
    compositionErrors: node => errorsOrNone(node.id, node.composed.errors),
    canBeApproved: node => canBeApproved(node),
    canBeApprovedByViewer: (node, _args, { world }) =>
      canBeApproved(node) && can(world, node.target, 'schemaCheck:approve'),
  },
};

/** Only unapproved breaking changes can be let through. Errors have to be fixed. */
export function canBeApproved(node: CheckNode) {
  return (
    node.composed.sdl != null &&
    node.unapproved.length > 0 &&
    !node.policy.some(finding => finding.severity === 'error')
  );
}
