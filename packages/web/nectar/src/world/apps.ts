import { coordinatesOf, servedSchema } from './history';
import { hash, idOf } from './ids';
import { length } from './time';
import { operationHash, trafficOf } from './traffic';
import type { AppDeployment, AppProtection, Duration, Operation } from './types';
import type { TargetNode } from './world';

export type AppNode = {
  id: string;
  target: TargetNode;
  data: AppDeployment;
  /** Set when it is retired in the session. */
  retired?: Duration;
};

export type DocumentNode = {
  id: string;
  hash: string;
  body: string;
  operationName: string;
  insightsHash: string;
  operation: Operation;
};

const held = new WeakMap<TargetNode, AppNode[]>();

/** A target's app deployments, newest first. */
export function appsOf(target: TargetNode): AppNode[] {
  let apps = held.get(target);
  if (!apps) {
    apps = (target.data.apps ?? []).map(data => ({
      id: idOf('app', target.id, data.name, data.version),
      target,
      data,
    }));
    held.set(target, apps);
  }
  return apps;
}

export const retiredOf = (app: AppNode): Duration | undefined => app.retired ?? app.data.retired;

export const statusOf = (app: AppNode) =>
  retiredOf(app) ? ('retired' as const) : app.data.activated ? ('active' as const) : 'pending';

const sending = (app: AppNode) =>
  statusOf(app) === 'active' &&
  (app.target.project.data.clients ?? []).some(
    client => client.name === app.data.name && client.versions.includes(app.data.version),
  );

/** How long ago a deployment last sent a request. Nothing for one that never did. */
export function lastUsedOf(app: AppNode): Duration | undefined {
  if (sending(app) && app.target.project.data.traffic) {
    // The busier a version, the more recent its last request.
    return { minutes: 1 + (hash(app.id) % 4) };
  }
  return app.data.lastUsed;
}

/** The share of the target's requests a deployment sent over the last days, from 0 to 100. */
export function trafficShareOf(app: AppNode, now: Date, days: number): number | null {
  if (!sending(app)) {
    return lastUsedOf(app) ? 0 : null;
  }
  const traffic = trafficOf(app.target, now);
  const from = now.getTime() - days * 86_400_000;
  const all = traffic.requests(() => true, from, now.getTime());
  const own = traffic.requests(
    atom => atom.client === app.data.name && atom.version === app.data.version,
    from,
    now.getTime(),
  );
  return all > 0 ? (own / all) * 100 : null;
}

const documents = new WeakMap<AppNode, DocumentNode[]>();

/** The operations a deployment may send: the project's that name its app, by document hash. */
export function documentsOf(app: AppNode): DocumentNode[] {
  let made = documents.get(app);
  if (!made) {
    made = (app.target.project.data.operations ?? [])
      .filter(operation => !operation.clients || operation.clients.includes(app.data.name))
      .map(operation => {
        const digest = [1, 2, 3, 4]
          .map(seed =>
            hash(operation.document, seed + 10)
              .toString(16)
              .padStart(8, '0'),
          )
          .join('');
        return {
          id: digest,
          hash: digest,
          body: operation.document.trim(),
          operationName: operation.name,
          insightsHash: operationHash(operation),
          operation,
        };
      })
      .sort((a, b) => a.hash.localeCompare(b.hash));
    documents.set(app, made);
  }
  return made;
}

/** Whether a document asks for a schema coordinate, in the target's schema as it is served. */
export function asksFor(app: AppNode, document: DocumentNode, coordinates: readonly string[]) {
  const schema = servedSchema(app.target);
  if (!schema) {
    return false;
  }
  const used = coordinatesOf(schema, document.operation);
  return coordinates.some(coordinate => used.has(coordinate));
}

export const newestFirst = (a: Duration | undefined, b: Duration | undefined) =>
  (a ? length(a) : Infinity) - (b ? length(b) : Infinity);

export type Protection = Required<AppProtection>;

const protections = new WeakMap<TargetNode, Protection>();

/** A target's retirement protection, with the API's settings for what was not written. */
export function protectionOf(target: TargetNode): Protection {
  let protection = protections.get(target);
  if (!protection) {
    protection = {
      enabled: false,
      minDaysInactive: 7,
      minDaysSinceCreation: 7,
      maxTrafficPercentage: 1,
      trafficPeriodDays: 30,
      ruleLogic: 'AND',
      ...target.data.appProtection,
    };
    protections.set(target, protection);
  }
  return protection;
}

export const setProtection = (target: TargetNode, protection: Protection): void => {
  protections.set(target, protection);
};
