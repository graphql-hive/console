import { historyOf, publish, type VersionNode } from './history';
import { idOf } from './ids';
import { projectSettingsOf, settingsOf } from './settings';
import type { Duration, Upgrade } from './types';
import type { ProjectNode, TargetNode, World } from './world';

/** A version of Hive's composition library that a federation project composed by Hive runs on. */
export type CompositionVersionNode = {
  id: string;
  number: number;
  name: string;
  build: string;
  released: Duration;
  /** How long until projects on an older version move to it. Left out once it is Hive's default. */
  defaultIn?: Duration;
  /** How long it can still be chosen. Left out while nothing replaces it. */
  selectableFor?: Duration;
  /** How long until targets set to it are moved off. */
  removedIn?: Duration;
  /** The first CLI release that composes with it on a developer's machine. */
  cli?: string;
  /** What it does differently from the version before. */
  changes: readonly string[];
};

/**
 * Hive's composition versions, oldest first. They are Hive's and not an organization's, so every
 * organization is at the same point: the second is out, and the first is still the default.
 */
export const compositionVersions: readonly CompositionVersionNode[] = [
  {
    id: idOf('composition-version', '1'),
    number: 1,
    name: 'Composition 1',
    build: '0.27.1',
    released: { weeks: 70 },
    selectableFor: { days: 22 },
    removedIn: { days: 59 },
    changes: [],
  },
  {
    id: idOf('composition-version', '2'),
    number: 2,
    name: 'Composition 2',
    build: '0.27.3',
    released: { days: 34 },
    defaultIn: { days: 29 },
    cli: '0.68.8',
    changes: [
      'A field can’t be deprecated when the interface field it implements isn’t. GraphQL.js 17 rejects such a schema.',
      'Contracts keep the untagged arguments of a field they include.',
    ],
  },
];

export const newestVersion = compositionVersions.at(-1)!;
/** What a project composes on until it says otherwise. */
export const hiveDefault = compositionVersions.findLast(version => !version.defaultIn)!;

export const versionBy = (number: number | undefined) =>
  number === undefined ? undefined : compositionVersions.find(one => one.number === number);

const defaults = new WeakMap<ProjectNode, CompositionVersionNode>();
const pins = new WeakMap<TargetNode, CompositionVersionNode | null>();
const ran = new WeakMap<TargetNode, Duration>();

/** Versions are for federation projects Hive composes itself, and not for a target held on Legacy v1. */
export const hasVersions = (project: ProjectNode) =>
  project.data.type === 'FEDERATION' && projectSettingsOf(project).composition === 'native';
export const targetHasVersions = (world: World, target: TargetNode) =>
  hasVersions(target.project) &&
  !settingsOf(target, world.targetsOf(target.project)).forcedLegacyComposition;

export const defaultOf = (project: ProjectNode) =>
  defaults.get(project) ?? versionBy(project.data.compositionVersion) ?? hiveDefault;
/** The version a target was set to. Nothing when it follows its project. */
export const pinOf = (target: TargetNode) =>
  pins.has(target) ? (pins.get(target) ?? undefined) : versionBy(target.data.compositionVersion);
export const composesOn = (target: TargetNode) => pinOf(target) ?? defaultOf(target.project);

const servedOf = (target: TargetNode) =>
  historyOf(target).versions.find(version => version.composed.sdl);

/** How a target composes: what it is on, what it is set to and when it moves. */
export type TargetCompositionNode = { target: TargetNode };

export type UpgradeStatus = 'READY' | 'FAILS' | 'CONTRACT_FAILS' | 'NO_SCHEMA' | 'NOT_TRIED';

/** A target composed on the newest version, beside the same schema on the version before it. */
export type UpgradeReportNode = {
  id: string;
  target: TargetNode;
  from: CompositionVersionNode;
  to: CompositionVersionNode;
  status: UpgradeStatus;
  found: Upgrade;
  /** The version it recomposed: the newest one that went together. */
  served?: VersionNode;
  /** When it last ran. Left out when it has not. */
  ran?: Duration;
};

const usualRun: Duration = { hours: 1, minutes: 18 };

export function reportOf(target: TargetNode): UpgradeReportNode | undefined {
  const from = compositionVersions.at(-2);
  if (!from) {
    return undefined;
  }
  const found = target.data.upgrade ?? {};
  const served = servedOf(target);
  const inSession = ran.get(target);
  const tried = inSession !== undefined || !found.untried || composesOn(target) === newestVersion;
  const status: UpgradeStatus = !served
    ? 'NO_SCHEMA'
    : !tried
      ? 'NOT_TRIED'
      : found.errors?.length
        ? 'FAILS'
        : Object.values(found.contracts ?? {}).some(contract => 'errors' in contract)
          ? 'CONTRACT_FAILS'
          : 'READY';
  return {
    id: idOf('upgrade-report', target.id),
    target,
    from,
    to: newestVersion,
    status,
    found,
    served,
    ran: served && tried ? (inSession ?? found.ran ?? usualRun) : undefined,
  };
}

/** Composes the target on the newest version again, now. */
export function runReport(target: TargetNode): void {
  ran.set(target, {});
}

// A target that changes version is recomposed at once. What comes out is a new version in its
// history, unless it no longer goes together: then what it served stays.
function recompose(target: TargetNode, before: CompositionVersionNode, by: string): void {
  const now = composesOn(target);
  if (now === before) {
    return;
  }
  ran.set(target, {});
  const served = servedOf(target);
  if (!served || (now === newestVersion && target.data.upgrade?.errors?.length)) {
    return;
  }
  const commit = `composition-${now.number}`;
  if ('sdl' in served.schema) {
    publish(target, { sdl: served.schema.sdl, by, commit });
    return;
  }
  const service = served.schema.services[0];
  if (service) {
    publish(target, { sdl: service.sdl, service: service.name, by, commit });
  }
}

/** Sets a target to a version, or back to following its project when none is given. */
export function setPin(
  target: TargetNode,
  version: CompositionVersionNode | undefined,
  by: string,
): void {
  const before = composesOn(target);
  pins.set(target, version ?? null);
  recompose(target, before, by);
}

/** Changes what a project's targets compose on, for every target that follows it. */
export function setDefault(
  world: World,
  project: ProjectNode,
  version: CompositionVersionNode,
  by: string,
): void {
  const before = world.targetsOf(project).map(target => [target, composesOn(target)] as const);
  defaults.set(project, version);
  for (const [target, was] of before) {
    recompose(target, was, by);
  }
}

/** Leaving native composition forgets what was chosen: coming back starts on Hive's default. */
export function forgetVersions(world: World, project: ProjectNode): void {
  defaults.set(project, hiveDefault);
  for (const target of world.targetsOf(project)) {
    pins.set(target, null);
  }
}
