import type {
  FailedSchemaCheckResolvers,
  Resolvers,
  SuccessfulSchemaCheckResolvers,
} from '../__generated__/types';
import { can } from '../answer/can';
import { connection } from '../answer/connection';
import { historyOf, type ChangeNode, type CheckNode, type VersionNode } from '../world/history';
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
import type { World } from '../world/world';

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
      ? { ...listed(breaking.slice(from, first == null ? undefined : from + first)) }
      : null;
  },
  schemaPolicyWarnings: node => policy(node, 'warning'),
  schemaPolicyErrors: node => policy(node, 'error'),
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

export const schemaHistoryResolvers: Resolvers = {
  Target: {
    hasSchema: target => historyOf(target).versions.length > 0,
    latestSchemaVersion: target => historyOf(target).versions[0] ?? null,
    latestValidSchemaVersion: target =>
      historyOf(target).versions.find(version => version.composed.sdl) ?? null,
    schemaVersions: (target, page) => connection(historyOf(target).versions, page),
    schemaVersion: (target, { id }) =>
      historyOf(target).versions.find(version => version.id === id) ?? null,
    schemaChecks: (target, page) => connection(historyOf(target).checks, page),
    schemaCheck: (target, { id }) => historyOf(target).checks.find(one => one.id === id) ?? null,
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
    usageStatistics: (node, _args, { now }) => {
      if (node.usedBy.length === 0) {
        return null;
      }
      // The API looks at the last seven days unless the target's check rules say otherwise.
      const to = now.getTime();
      const from = to - 7 * 24 * 3_600_000;
      const traffic = trafficOf(node.target, now);
      const total = traffic.requests(() => true, from, to);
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
      const clients = [...new Set(traffic.atoms.filter(affected).map(atom => atom.client))];
      const byCount = (a: { count: number }, b: { count: number }) => b.count - a.count;
      return {
        schemaCoordinate: node.change.path ?? null,
        topAffectedOperations: node.usedBy
          .map(operation => ({
            name: operation.name,
            hash: operationHash(operation),
            ...counted(traffic.requests(atom => atom.operation === operation, from, to)),
          }))
          .sort(byCount),
        topAffectedClients: clients
          .map(name => ({
            name,
            ...counted(traffic.requests(atom => affected(atom) && atom.client === name, from, to)),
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
      canBeApproved(node) && can(world, node.target.project.organization, 'schemaCheck:approve'),
  },
};

/** Only unapproved breaking changes can be let through. Errors have to be fixed. */
function canBeApproved(node: CheckNode) {
  return (
    node.composed.sdl != null &&
    node.unapproved.length > 0 &&
    !node.policy.some(finding => finding.severity === 'error')
  );
}
