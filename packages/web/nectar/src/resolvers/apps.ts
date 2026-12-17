import type { AppDeploymentsSortInput, Resolvers } from '../__generated__/types';
import { allowed } from '../answer/can';
import { connection } from '../answer/connection';
import { targetBy } from '../answer/find';
import {
  appsOf,
  asksFor,
  documentsOf,
  lastUsedOf,
  newestFirst,
  protectionOf,
  retiredOf,
  setProtection,
  statusOf,
  trafficShareOf,
  type AppNode,
} from '../world/apps';
import { ago, length } from '../world/time';

const day = 86_400_000;

// The API shows 20 a page at most, and that many when it is not told.
const page = ({ first, after }: { first?: number | null; after?: string | null }) => ({
  first: first && first > 0 ? Math.min(first, 20) : 20,
  after,
});

function sorted(apps: readonly AppNode[], sort: AppDeploymentsSortInput | null | undefined) {
  const by = {
    CREATED_AT: (app: AppNode) => app.data.created,
    ACTIVATED_AT: (app: AppNode) => app.data.activated,
    LAST_USED: lastUsedOf,
  }[sort?.field ?? 'CREATED_AT'];
  const ordered = [...apps].sort((a, b) => newestFirst(by(a), by(b)));
  // Whichever way it runs, one without the date comes last.
  return sort?.direction === 'ASC'
    ? [...ordered.filter(app => by(app)).reverse(), ...ordered.filter(app => !by(app))]
    : ordered;
}

const before = (moment: Date | string | null | undefined, now: Date, since: number) =>
  moment != null && now.getTime() - since < new Date(moment).getTime();

// Why a deployment may not be retired yet, in the API's order and words.
function blocked(app: AppNode, now: Date) {
  const protection = protectionOf(app.target);
  if (!protection.enabled) {
    return null;
  }
  const used = lastUsedOf(app);
  const daysSinceLastUsed = used ? Math.floor(length(used) / day) : null;
  const traffic = trafficShareOf(app, now, protection.trafficPeriodDays);
  const created = now.getTime() - length(app.data.created);
  const daysSinceCreation = Math.floor(now.getTime() / day) - Math.floor(created / day);
  const inactiveEnough =
    daysSinceLastUsed === null || daysSinceLastUsed >= protection.minDaysInactive;
  const lowTraffic = traffic === null || traffic <= protection.maxTrafficPercentage;
  let reason: string | null = null;
  if (daysSinceCreation < protection.minDaysSinceCreation) {
    reason = `App deployment was created ${daysSinceCreation} days ago, but requires at least ${protection.minDaysSinceCreation} days since creation`;
  } else if (used && protection.ruleLogic === 'OR') {
    reason =
      !inactiveEnough && !lowTraffic
        ? `App deployment was used ${daysSinceLastUsed} days ago (requires ${protection.minDaysInactive}) and has ${traffic?.toFixed(2)}% traffic (max ${protection.maxTrafficPercentage}%)`
        : null;
  } else if (used && !inactiveEnough) {
    reason = `App deployment was used ${daysSinceLastUsed} days ago, but requires ${protection.minDaysInactive} days of inactivity`;
  } else if (used && !lowTraffic) {
    reason = `App deployment has ${traffic?.toFixed(2)}% of traffic, but maximum allowed is ${protection.maxTrafficPercentage}%`;
  }
  return reason === null
    ? null
    : {
        message: `App deployment retirement blocked by protection settings. ${reason}.`,
        protectionDetails: {
          lastUsed: used ? ago(now, used) : null,
          daysSinceLastUsed,
          requiredMinDaysInactive: protection.minDaysInactive,
          currentTrafficPercentage: traffic,
          maxTrafficPercentage: protection.maxTrafficPercentage,
        },
      };
}

/** Whether a deployment could be retired now, with the numbers the answer rests on. */
export function verdictOf(app: AppNode, now: Date) {
  const protection = protectionOf(app.target);
  const used = lastUsedOf(app);
  const created = now.getTime() - length(app.data.created);
  const refusal = blocked(app, now);
  return {
    allowed: refusal === null,
    blockedBy: refusal?.message ?? null,
    daysSinceCreation: Math.floor(now.getTime() / day) - Math.floor(created / day),
    requiredMinDaysSinceCreation: protection.enabled ? protection.minDaysSinceCreation : null,
    daysSinceLastUsed: used ? Math.floor(length(used) / day) : null,
    requiredMinDaysInactive: protection.enabled ? protection.minDaysInactive : null,
    currentTrafficPercentage: protection.enabled
      ? trafficShareOf(app, now, protection.trafficPeriodDays)
      : null,
    maxTrafficPercentage: protection.enabled ? protection.maxTrafficPercentage : null,
  };
}

const least = (value: number | null | undefined, floor: number, message: string) =>
  value != null && value < floor ? message : null;

export const appResolvers: Resolvers = {
  Organization: {
    isAppDeploymentsEnabled: () => true,
  },
  Target: {
    viewerCanViewAppDeployments: () => true,
    appDeployments: (target, { sort, ...args }) => {
      const apps = appsOf(target);
      return { ...connection(sorted(apps, sort), page(args)), total: apps.length };
    },
    appDeployment: (target, { appName, appVersion }) =>
      appsOf(target).find(app => app.data.name === appName && app.data.version === appVersion) ??
      null,
    activeAppDeployments: (target, { filter, ...args }, { now }) => {
      const narrowed = filter.lastUsedBefore != null || filter.neverUsedAndCreatedBefore != null;
      const apps = appsOf(target).filter(app => {
        if (statusOf(app) !== 'active' || (filter.name && !app.data.name.includes(filter.name))) {
          return false;
        }
        const used = lastUsedOf(app);
        return (
          !narrowed ||
          (used
            ? before(filter.lastUsedBefore, now, length(used))
            : before(filter.neverUsedAndCreatedBefore, now, length(app.data.created)))
        );
      });
      return { ...connection(apps, page(args)), total: apps.length };
    },
    appDeploymentProtectionConfiguration: target => {
      const protection = protectionOf(target);
      return { ...protection, isEnabled: protection.enabled };
    },
  },
  AppDeployment: {
    name: app => app.data.name,
    version: app => app.data.version,
    status: statusOf,
    createdAt: (app, _args, { now }) => ago(now, app.data.created),
    activatedAt: (app, _args, { now }) =>
      app.data.activated ? ago(now, app.data.activated) : null,
    retiredAt: (app, _args, { now }) => {
      const retired = retiredOf(app);
      return retired ? ago(now, retired) : null;
    },
    lastUsed: (app, _args, { now }) => {
      const used = lastUsedOf(app);
      return used ? ago(now, used) : null;
    },
    totalDocumentCount: app => documentsOf(app).length,
    documents: (app, { filter, ...args }) => {
      const wanted = filter?.operationName?.trim().toLowerCase() ?? '';
      const coordinates = filter?.schemaCoordinates;
      const found = documentsOf(app).filter(
        document =>
          document.operationName.toLowerCase().includes(wanted) &&
          (!coordinates || asksFor(app, document, coordinates)),
      );
      // A search lists the names that start with what was typed first.
      const listed = wanted
        ? [...found].sort(
            (a, b) =>
              a.operationName.toLowerCase().indexOf(wanted) -
                b.operationName.toLowerCase().indexOf(wanted) ||
              a.operationName.localeCompare(b.operationName),
          )
        : found;
      return connection(listed, page(args));
    },
  },
  Mutation: {
    retireAppDeployment: (_, { input }, { world, now }) => {
      const target = input.target && targetBy(world, input.target);
      if (!target) {
        throw new Error("Missing permission for performing 'appDeployment:retire' on resource");
      }
      allowed(world, target, 'appDeployment:retire');
      const refused = (message: string) => ({
        ok: null,
        error: { message, protectionDetails: null },
      });
      const app = appsOf(target).find(
        one => one.data.name === input.appName && one.data.version === input.appVersion,
      );
      if (!app) {
        return refused('App deployment not found');
      }
      if (statusOf(app) === 'pending') {
        return refused('App deployment is not active');
      }
      if (statusOf(app) === 'retired') {
        return refused('App deployment is already retired');
      }
      const protectedBy = input.force ? null : blocked(app, now);
      if (protectedBy) {
        return { ok: null, error: protectedBy };
      }
      app.retired = {};
      return { ok: { retiredAppDeployment: app }, error: null };
    },
    updateTargetAppDeploymentProtectionConfiguration: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        throw new Error("Missing permission for performing 'target:modifySettings' on resource");
      }
      allowed(world, target, 'target:modifySettings');
      const given = input.appDeploymentProtectionConfiguration;
      const inputErrors = {
        minDaysInactive: least(
          given.minDaysInactive,
          0,
          'Minimum days inactive must be at least 0',
        ),
        minDaysSinceCreation: least(
          given.minDaysSinceCreation,
          0,
          'Minimum days since creation must be at least 0',
        ),
        maxTrafficPercentage:
          least(given.maxTrafficPercentage, 0, 'Maximum traffic percentage must be at least 0') ??
          (given.maxTrafficPercentage != null && given.maxTrafficPercentage > 100
            ? 'Maximum traffic percentage must be at most 100'
            : null),
        trafficPeriodDays: least(
          given.trafficPeriodDays,
          1,
          'Traffic period days must be at least 1',
        ),
      };
      if (Object.values(inputErrors).some(problem => problem !== null)) {
        return { ok: null, error: { message: 'Please check your input.', inputErrors } };
      }
      const current = protectionOf(target);
      setProtection(target, {
        enabled: given.isEnabled ?? current.enabled,
        minDaysInactive: given.minDaysInactive ?? current.minDaysInactive,
        minDaysSinceCreation: given.minDaysSinceCreation ?? current.minDaysSinceCreation,
        maxTrafficPercentage: given.maxTrafficPercentage ?? current.maxTrafficPercentage,
        trafficPeriodDays: given.trafficPeriodDays ?? current.trafficPeriodDays,
        ruleLogic: given.ruleLogic ?? current.ruleLogic,
      });
      return { ok: { target }, error: null };
    },
  },
};
