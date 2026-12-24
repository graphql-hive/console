import { getOperationAST, parse } from 'graphql';
import type { Resolvers } from '../__generated__/types';
import { projectBy } from '../answer/find';
import { withinRetention } from '../answer/retention';
import { ownersOf } from '../world/explorer';
import { historyOf, touches } from '../world/history';
import { hash } from '../world/ids';
import { operationHash, overTime, trafficOf, type Atom, type StatsNode } from '../world/traffic';
import type { Operation } from '../world/types';
import type { TargetNode } from '../world/world';

type Period = { from: string; to: string };

const span = (period: Period) =>
  [new Date(period.from).getTime(), new Date(period.to).getTime()] as const;

const everything = () => true;

// The API's own id for an operation in usage: its name and hash, hashed together.
const idOf = (operation: Operation) =>
  hash(`${operation.name}__${operationHash(operation)}`)
    .toString(16)
    .padStart(8, '0');

const kinds = new WeakMap<Operation, 'query' | 'mutation' | 'subscription'>();

export const kindOf = (operation: Operation) => {
  let kind = kinds.get(operation);
  if (!kind) {
    kind = getOperationAST(parse(operation.document))?.operation ?? 'query';
    kinds.set(operation, kind);
  }
  return kind;
};

export const typeOf = {
  query: 'QUERY',
  mutation: 'MUTATION',
  subscription: 'SUBSCRIPTION',
} as const;

const slice = (
  target: TargetNode,
  now: Date,
  period: Period,
  pick: (atom: Atom) => boolean = everything,
): StatsNode => {
  const [from, to] = span(period);
  withinRetention(target.project.organization, from, now);
  return { target, traffic: trafficOf(target, now), pick, from, to };
};

const unique = <Value>(values: readonly Value[]) => [...new Set(values)];

const page = <Node>(nodes: readonly Node[]) => ({
  edges: nodes.map(node => ({ node, cursor: '' })),
  pageInfo: { hasNextPage: false, hasPreviousPage: false, endCursor: '', startCursor: '' },
});

const percentOf = (count: number, total: number) => (total === 0 ? 0 : (count / total) * 100);

const requests = ({ traffic, pick, from, to }: StatsNode) => traffic.requests(pick, from, to);
const failures = ({ traffic, pick, from, to }: StatsNode) => traffic.failures(pick, from, to);

/** The operations in a slice, busiest first, each with its own numbers. */
function operationsOf(stats: StatsNode) {
  const { traffic, pick, from, to } = stats;
  const total = requests(stats);
  return page(
    unique(traffic.atoms.filter(pick).map(atom => atom.operation))
      .map(operation => {
        const mine = (atom: Atom) => pick(atom) && atom.operation === operation;
        const count = traffic.requests(mine, from, to);
        return {
          id: idOf(operation),
          operationHash: operationHash(operation),
          name: operation.name,
          kind: kindOf(operation),
          count,
          countOk: count - traffic.failures(mine, from, to),
          percentage: percentOf(count, total),
          duration: traffic.durations(mine, from, to),
        };
      })
      .filter(operation => operation.count > 0)
      .sort((a, b) => b.count - a.count),
  );
}

function versionsOf(stats: StatsNode, client: string) {
  const { traffic, pick, from, to } = stats;
  const sent = (atom: Atom) => pick(atom) && atom.client === client;
  const total = traffic.requests(sent, from, to);
  return unique(traffic.atoms.filter(sent).map(atom => atom.version))
    .map(version => {
      const count = traffic.requests(atom => sent(atom) && atom.version === version, from, to);
      return { version, count, percentage: percentOf(count, total) };
    })
    .filter(version => version.count > 0)
    .sort((a, b) => b.count - a.count);
}

function clientsOf(stats: StatsNode) {
  const { traffic, pick, from, to } = stats;
  const total = requests(stats);
  return page(
    unique(traffic.atoms.filter(pick).map(atom => atom.client))
      .map(name => {
        const count = traffic.requests(atom => pick(atom) && atom.client === name, from, to);
        return {
          name,
          count,
          percentage: percentOf(count, total),
          versions: versionsOf(stats, name),
        };
      })
      .filter(client => client.count > 0)
      .sort((a, b) => b.count - a.count),
  );
}

const requestsOverTime = (stats: StatsNode, resolution: number) =>
  overTime(stats.from, stats.to, resolution, (start, end) =>
    stats.traffic.requests(stats.pick, start, end),
  );

const failuresOverTime = (stats: StatsNode, resolution: number) =>
  overTime(stats.from, stats.to, resolution, (start, end) =>
    stats.traffic.failures(stats.pick, start, end),
  );

export const usageResolvers: Resolvers = {
  Query: {
    // The clients of several of a project's targets together, without their versions, as in the API.
    clientStatsByTargets: (_, { selector }, { world, now }) => {
      const project = projectBy(world, { bySelector: selector });
      const slices = (project ? world.targetsOf(project) : [])
        .filter(target => selector.targetIds.includes(target.id))
        .map(target => slice(target, now, selector.period));
      const counts = new Map<string, number>();
      for (const { traffic, from, to } of slices) {
        for (const name of unique(traffic.atoms.map(atom => atom.client))) {
          const count = traffic.requests(atom => atom.client === name, from, to);
          counts.set(name, (counts.get(name) ?? 0) + count);
        }
      }
      const total = slices.reduce((sum, one) => sum + requests(one), 0);
      return page(
        [...counts]
          .filter(([, count]) => count > 0)
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => ({
            name,
            count,
            percentage: percentOf(count, total),
            versions: [],
          })),
      );
    },
  },
  Target: {
    totalRequests: (target, { period }, { now }) => requests(slice(target, now, period)),
    requestsOverTime: (target, { period, resolution }, { now }) =>
      requestsOverTime(slice(target, now, period), resolution),
    hasCollectedSubscriptionOperations: (target, _args, { now }) =>
      trafficOf(target, now).atoms.some(atom => kindOf(atom.operation) === 'subscription'),
    operation: (target, { hash: wanted }) => {
      const operation = (target.project.data.operations ?? []).find(
        one => operationHash(one) === wanted,
      );
      return operation
        ? {
            hash: wanted,
            name: operation.name,
            body: operation.document,
            type: typeOf[kindOf(operation)],
          }
        : null;
    },
    operationsStats: (target, { period, filter }, { now }) => {
      const operations = filter?.operationIds;
      const versions = filter?.clientVersionFilters;
      const clients = filter?.clientNames;
      const coordinates = (filter?.schemaCoordinates ?? []).map(one => touches(target, one));
      return slice(target, now, period, atom => {
        if (operations?.length) {
          const named = operations.includes(idOf(atom.operation)) || operations.includes(atom.hash);
          if (named === (filter?.excludeOperations === true)) {
            return false;
          }
        }
        if (versions?.length) {
          const named = versions.some(
            one =>
              one.clientName === atom.client &&
              (!one.versions?.length || one.versions.includes(atom.version)),
          );
          if (named === (filter?.excludeClientVersionFilters === true)) {
            return false;
          }
        }
        if (clients?.length && !clients.includes(atom.client)) {
          return false;
        }
        return coordinates.length === 0 || coordinates.some(touched => touched(atom.operation));
      });
    },
    clientStats: (target, { clientName, period }, { now }) =>
      slice(target, now, period, atom => atom.client === clientName),
    schemaCoordinateStats: (target, { schemaCoordinate, period }, { now }) => {
      const touched = touches(target, schemaCoordinate);
      return {
        ...slice(target, now, period, atom => touched(atom.operation)),
        coordinate: schemaCoordinate,
      };
    },
  },
  OperationsStats: {
    totalRequests: requests,
    totalFailures: failures,
    totalOperations: stats => operationsOf(stats).edges.length,
    operations: operationsOf,
    clients: clientsOf,
    duration: ({ traffic, pick, from, to }) => traffic.durations(pick, from, to),
    requestsOverTime: (stats, { resolution }) => requestsOverTime(stats, resolution),
    failuresOverTime: (stats, { resolution }) => failuresOverTime(stats, resolution),
    durationOverTime: (stats, { resolution }) =>
      overTime(stats.from, stats.to, resolution, (start, end) =>
        stats.traffic.durations(stats.pick, start, end),
      ).map(({ date, value }) => ({ date, duration: value })),
  },
  ClientStats: {
    totalRequests: requests,
    totalVersions: stats =>
      unique(stats.traffic.atoms.filter(stats.pick).map(atom => atom.version)).length,
    versions: (stats, { limit }) => {
      const [first] = stats.traffic.atoms.filter(stats.pick);
      return first ? versionsOf(stats, first.client).slice(0, limit) : [];
    },
    operations: operationsOf,
    requestsOverTime: (stats, { resolution }) => requestsOverTime(stats, resolution),
  },
  SchemaCoordinateStats: {
    // Nectar's usage holds requests, so a field is resolved once for each request that asks for it.
    totalResolutions: requests,
    resolutionsOverTime: (stats, { resolution }) => requestsOverTime(stats, resolution),
    // Error codes by field need subgraph visibility, which no organization here has.
    errorCodes: () => null,
    errorCodesOverTime: () => null,
    supergraphMetadata: stats => {
      const version = historyOf(stats.target).versions.find(one => one.composed.sdl);
      return version && stats.coordinate && 'services' in version.schema
        ? { ownedByServiceNames: ownersOf(version, stats.coordinate), metadata: null }
        : null;
    },
    totalRequests: requests,
    totalFailures: failures,
    operations: operationsOf,
    clients: clientsOf,
    requestsOverTime: (stats, { resolution }) => requestsOverTime(stats, resolution),
    failuresOverTime: (stats, { resolution }) => failuresOverTime(stats, resolution),
  },
};
