import type { Resolvers } from '../__generated__/types';
import { withinRetention } from '../answer/retention';
import {
  deprecatedTypes,
  explorerOf,
  ownersOf,
  typeNode,
  typesOf,
  unusedTypes,
  usageOf,
  type ExplorerNode,
  type PartNode,
  type TypeNode,
} from '../world/explorer';
import type { VersionNode } from '../world/history';
import { operationHash, retentionDays } from '../world/traffic';

const day = 86_400_000;

/** The span the explorer counts usage over: what was asked, or the API's month within retention. */
function opened(
  version: VersionNode,
  now: Date,
  period: { from: string; to: string } | null | undefined,
): ExplorerNode | null {
  const organization = version.target.project.organization;
  if (period) {
    const from = new Date(period.from).getTime();
    withinRetention(organization, from, now);
    return explorerOf(version, now, from, new Date(period.to).getTime());
  }
  const days = Math.min(30, retentionDays[organization.data.plan]);
  return explorerOf(version, now, now.getTime() - days * day, now.getTime());
}

const usage = (node: PartNode | TypeNode) => ({
  explorer: node.explorer,
  coordinate: node.coordinate,
});

const supergraphMetadata = (node: PartNode | TypeNode) => {
  const ownedByServiceNames = ownersOf(node.explorer.version, node.coordinate);
  return 'services' in node.explorer.version.schema
    ? { ownedByServiceNames, metadata: null }
    : null;
};

const named = {
  name: (node: PartNode | TypeNode) => node.name,
  description: (node: PartNode | TypeNode) => node.description ?? null,
  usage,
  supergraphMetadata,
};
const deprecable = {
  ...named,
  deprecationReason: (part: PartNode) => part.deprecationReason ?? null,
  isDeprecated: (part: PartNode) => part.deprecationReason != null,
};
const typed = { ...deprecable, type: (part: PartNode) => part.type ?? '' };
const withFields = { ...named, fields: (type: TypeNode) => type.fields ?? [] };
const implementing = { ...withFields, interfaces: (type: TypeNode) => type.interfaces ?? [] };

const root = (explorer: ExplorerNode, type: { name: string } | null | undefined) =>
  type ? typeNode(explorer, explorer.schema.getType(type.name)!) : null;

export const explorerResolvers: Resolvers = {
  SchemaVersion: {
    explorer: (version, { usage: asked }, { now }) => opened(version, now, asked?.period),
    unusedSchema: (version, { period }, { now }) => {
      const explorer = opened(version, now, period?.absoluteRange);
      return explorer && { ...explorer, unused: true, types: unusedTypes(explorer) };
    },
    deprecatedSchema: (version, { period }, { now }) => {
      const explorer = opened(version, now, period?.absoluteRange);
      return explorer && { ...explorer, types: deprecatedTypes(explorer) };
    },
  },
  SchemaExplorer: {
    types: typesOf,
    type: (explorer, { name }) => {
      const type = explorer.schema.getType(name);
      return type && !name.startsWith('__') ? typeNode(explorer, type) : null;
    },
    query: explorer => root(explorer, explorer.schema.getQueryType()),
    mutation: explorer => root(explorer, explorer.schema.getMutationType()),
    subscription: explorer => root(explorer, explorer.schema.getSubscriptionType()),
    subgraphNames: ({ version }) =>
      'services' in version.schema ? version.schema.services.map(service => service.name) : [],
    metadataAttributes: () => null,
  },
  UnusedSchemaExplorer: { types: explorer => explorer.types ?? [] },
  DeprecatedSchemaExplorer: { types: explorer => explorer.types ?? [] },
  GraphQLObjectType: implementing,
  GraphQLInterfaceType: implementing,
  GraphQLInputObjectType: withFields,
  GraphQLEnumType: { ...named, values: type => type.values ?? [] },
  GraphQLUnionType: { ...named, members: type => type.members ?? [] },
  GraphQLScalarType: named,
  GraphQLField: { ...typed, args: field => field.args ?? [] },
  GraphQLInputField: { ...typed, defaultValue: field => field.defaultValue ?? null },
  GraphQLArgument: {
    name: argument => argument.name,
    description: argument => argument.description ?? null,
    type: argument => argument.type ?? '',
    defaultValue: argument => argument.defaultValue ?? null,
    deprecationReason: argument => argument.deprecationReason ?? null,
    isDeprecated: argument => argument.deprecationReason != null,
    usage,
  },
  GraphQLEnumValue: deprecable,
  GraphQLUnionTypeMember: { name: named.name, usage, supergraphMetadata },
  SchemaCoordinateUsage: {
    total: ({ explorer, coordinate }) =>
      explorer.unused ? 0 : (usageOf(explorer).get(coordinate)?.total ?? 0),
    isUsed: ({ explorer, coordinate }) => !explorer.unused && usageOf(explorer).has(coordinate),
    errorTotal: ({ explorer, coordinate }) =>
      explorer.unused ? 0 : (usageOf(explorer).get(coordinate)?.failures ?? 0),
    // Nectar's usage counts requests, not how often each field was resolved.
    totalResolutions: () => null,
    usedByClients: ({ explorer, coordinate }) => {
      const clients = explorer.unused ? undefined : usageOf(explorer).get(coordinate)?.clients;
      return clients?.size ? [...clients] : null;
    },
    topOperations: ({ explorer, coordinate }, { limit }) =>
      explorer.unused
        ? []
        : [...(usageOf(explorer).get(coordinate)?.operations ?? [])]
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([operation, count]) => ({
              name: operation.name,
              hash: operationHash(operation),
              count,
            })),
  },
};
