import type { Resolvers } from '../__generated__/types';
import { allowed } from '../answer/can';
import { projectBy, targetBy } from '../answer/find';
import {
  composesOn,
  compositionVersions,
  defaultOf,
  hasVersions,
  newestVersion,
  pinOf,
  reportOf,
  runReport,
  setDefault,
  setPin,
  targetHasVersions,
  type UpgradeReportNode,
} from '../world/composition';
import { historyOf } from '../world/history';
import { hash } from '../world/ids';
import { contractsOf } from '../world/settings';
import { ago, length } from '../world/time';
import type { Duration } from '../world/types';

const day = 86_400_000;

// A date Hive announced is a whole day, so it does not move with the minute the session began.
const dayAhead = (now: Date, duration: Duration | undefined) =>
  duration
    ? new Date(Math.floor(now.getTime() / day) * day + length(duration)).toISOString()
    : null;

const refused = (message: string) => ({ ok: null, error: { message } });
const notVersioned = 'Composition versions are for Federation projects that Hive composes.';
const unknown = 'Composition version not found.';

const composes = (report: UpgradeReportNode) =>
  report.status === 'READY' || report.status === 'CONTRACT_FAILS';

const after = (report: UpgradeReportNode) => {
  const before = report.served?.composed.supergraph;
  return before === undefined || !composes(report)
    ? null
    : (report.found.supergraph ?? []).reduce((text, [from, to]) => text.replace(from, to), before);
};

export const compositionResolvers: Resolvers = {
  Query: {
    compositionVersions: () => [...compositionVersions],
  },
  CompositionVersion: {
    releasedAt: (version, _args, { now }) => ago(now, version.released),
    defaultFrom: (version, _args, { now }) => dayAhead(now, version.defaultIn),
    selectableUntil: (version, _args, { now }) => dayAhead(now, version.selectableFor),
    removedAt: (version, _args, { now }) => dayAhead(now, version.removedIn),
    cliVersion: version => version.cli ?? null,
    changes: version => [...version.changes],
  },
  Project: {
    compositionVersion: project => (hasVersions(project) ? defaultOf(project) : null),
    nextCompositionVersion: project =>
      hasVersions(project) && defaultOf(project) !== newestVersion ? newestVersion : null,
  },
  Target: {
    composition: (target, _args, { world }) =>
      targetHasVersions(world, target) ? { target } : null,
  },
  TargetComposition: {
    version: ({ target }) => composesOn(target),
    pinnedVersion: ({ target }) => pinOf(target) ?? null,
    pinnedUntil: ({ target }, _args, { now }) => dayAhead(now, pinOf(target)?.removedIn),
    movesAt: ({ target }, _args, { now }) =>
      pinOf(target) || composesOn(target) === newestVersion
        ? null
        : dayAhead(now, newestVersion.defaultIn),
    lastComposedAt: ({ target }, _args, { now }) => {
      const latest = historyOf(target).versions[0];
      return latest ? ago(now, latest.publish.ago) : null;
    },
    upgradeReport: ({ target }) => reportOf(target) ?? null,
  },
  CompositionUpgradeReport: {
    schemaVersion: report => report.served ?? null,
    ranAt: (report, _args, { now }) => (report.ran ? ago(now, report.ran) : null),
    durationMs: report => (report.ran ? 340 + (hash(report.id) % 120) : null),
    isOutOfDate: report => {
      const latest = historyOf(report.target).versions[0];
      return !!report.ran && !!latest && length(latest.publish.ago) < length(report.ran);
    },
    errors: report =>
      report.status === 'FAILS' ? (report.found.errors ?? []).map(message => ({ message })) : [],
    // Nothing written changes what clients see: only the supergraph and contracts differ.
    apiSchemaChanged: report => (composes(report) ? false : null),
    supergraphChanged: report =>
      composes(report) ? after(report) !== report.served?.composed.supergraph : null,
    supergraphBefore: report => (report.ran ? (report.served?.composed.supergraph ?? null) : null),
    supergraphAfter: after,
    contracts: (report, _args, { now }) =>
      report.ran
        ? contractsOf(report.target, now).map(contract => {
            const found = report.found.contracts?.[contract.contractName];
            const errors = found && 'errors' in found ? found.errors : [];
            const changes = found && 'changes' in found ? found.changes : [];
            return {
              contract,
              status:
                report.status === 'FAILS'
                  ? ('SKIPPED' as const)
                  : errors.length > 0
                    ? ('FAILS' as const)
                    : changes.length > 0
                      ? ('CHANGED' as const)
                      : ('SAME' as const),
              errors: report.status === 'FAILS' ? [] : errors.map(message => ({ message })),
              changes: report.status === 'FAILS' ? [] : [...changes],
            };
          })
        : [],
  },
  Mutation: {
    updateProjectCompositionVersion: (_, { input }, { world }) => {
      const project = projectBy(world, input.project);
      if (!project) {
        throw new Error("Missing permission for performing 'project:modifySettings' on resource");
      }
      allowed(world, project, 'project:modifySettings');
      const version = compositionVersions.find(one => one.id === input.versionId);
      if (!hasVersions(project)) {
        return refused(notVersioned);
      }
      if (!version) {
        return refused(unknown);
      }
      setDefault(world, project, version, world.viewer.key);
      return { ok: { updatedProject: project }, error: null };
    },
    updateTargetCompositionVersion: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        throw new Error("Missing permission for performing 'target:modifySettings' on resource");
      }
      allowed(world, target, 'target:modifySettings');
      const version =
        input.versionId == null
          ? undefined
          : compositionVersions.find(one => one.id === input.versionId);
      if (!targetHasVersions(world, target)) {
        return refused(notVersioned);
      }
      if (input.versionId != null && !version) {
        return refused(unknown);
      }
      setPin(target, version, world.viewer.key);
      return { ok: { updatedTarget: target }, error: null };
    },
    runCompositionUpgradeReport: (_, { input }, { world }) => {
      const target = targetBy(world, input.target);
      if (!target) {
        throw new Error("Missing permission for performing 'target:modifySettings' on resource");
      }
      allowed(world, target, 'target:modifySettings');
      if (!targetHasVersions(world, target)) {
        return refused(notVersioned);
      }
      runReport(target);
      const report = reportOf(target);
      return report ? { ok: { report }, error: null } : refused(unknown);
    },
  },
};
