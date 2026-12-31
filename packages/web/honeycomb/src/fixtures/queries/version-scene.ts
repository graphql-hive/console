import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { SchemaVersionQuery } from '../__generated__/graphql';
import type { VersionSubgraphRow } from '../../components/blocks/history/version-subgraphs';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { CheckGraph } from '../../components/navigation/check-graph-menu/check-graph-menu';
import { versionWords as words, type VersionChangeGroup, type VersionScene } from '../history';
import { dateOf, dayLabel, timeOf } from './format';
import {
  byKind,
  coordinateOf,
  dedent,
  firstName,
  kindCount,
  kindWords,
  sourcesOf,
  toFileChanges,
} from './schema-changes';
import { changesInWords, shortId, whenOf, type SchemaVersionsTarget } from './schema-history';

type Target = NonNullable<SchemaVersionQuery['target']>;
type Sides = { before: string; after: string };

/** A version of nectar's, as the Version page draws one. */
export type LiveVersion = {
  scene: VersionScene;
  monolith: boolean;
  sdl: { api: Sides; supergraph: Sides };
  /** Each subgraph's SDL before and in this version, by its name. */
  subgraphSdl: Record<string, Sides>;
  /** The subgraphs this version left as they were. */
  unchanged: string[];
  /** Each subgraph's own version in this one, by its name. */
  subgraphVersions: Record<string, string>;
  /** The target the version is in, by its slug. */
  target: string;
  /** What the target composes on. None unless Hive composes the project. */
  composition?: string;
  /** The project's targets, this one included, with what each serves and composes on now. */
  promoteTargets: PromoteTarget[];
};

/** A target a version can be promoted to. One that serves nothing has no valid version yet. */
export type PromoteTarget = { value: string; serves?: string; composition?: string };

const composes = { tone: 'neutral', label: words.statuses.composes } as const;
const didnt = { tone: 'danger', label: words.statuses.didnt } as const;

/** "today at 14:02", "yesterday at 09:15" or "on 19 Nov": when something happened, in a sentence. */
const saidWhen = (date: string, now: Date) => {
  const day = dayLabel(date, now);
  return day === 'Today' || day === 'Yesterday'
    ? words.when.at(day, timeOf(date))
    : words.when.on(dateOf(date));
};

const commitsOf = (
  schemas:
    | { edges: readonly { node: { service?: string | null; commit: string } }[] }
    | null
    | undefined,
) =>
  Object.fromEntries(
    (schemas?.edges ?? []).map(({ node }) => [node.service ?? 'schema', shortId(node.commit)]),
  );

/** A version of a target as the Version page's scene, with the SDL its tabs compare. */
export function toLiveVersion(
  target: Target | null | undefined,
  now: Date,
): LiveVersion | undefined {
  const version = target?.schemaVersion;
  if (!target || !version) {
    return undefined;
  }
  const monolith = target.project.type === 'SINGLE';
  const id = shortId(version.id);
  const previous = version.previousDiffableSchemaVersion;
  const compared = previous ? shortId(previous.id) : undefined;
  const live = target.latestValidSchemaVersion?.id === version.id;
  const serving = target.latestValidSchemaVersion
    ? shortId(target.latestValidSchemaVersion.id)
    : undefined;
  const author = firstName(version.meta?.author);
  const first = version.isComposable && (version.isFirstComposableVersion || !previous);

  const changes = (version.schemaChanges?.edges ?? []).map(edge => edge.node);
  const breaking = changes.filter(change => change.severityLevel === 'BREAKING');
  const dangerous = changes.filter(change => change.severityLevel === 'DANGEROUS');
  const safe = changes.filter(change => change.severityLevel === 'SAFE');
  const errors = (version.schemaCompositionErrors?.edges ?? []).map(edge => ({
    message: edge.node.message,
  }));
  const contracts = (version.contractVersions?.edges ?? []).map(edge => edge.node);

  const now_ = sourcesOf(version.schemas);
  const before = sourcesOf(previous?.schemas);
  const commits = commitsOf(version.schemas);
  const commitsBefore = commitsOf(previous?.schemas);
  const removed =
    version.origin.__typename === 'SchemaVersionSubgraphRemoveOrigin'
      ? version.origin.removedSubgraphs.map(one => one.name)
      : [];
  const published =
    version.origin.__typename === 'SchemaVersionPublishOrigin'
      ? (version.origin.publishedSubgraphs ?? []).map(one => one.name)
      : [];
  const names = [...new Set([...Object.keys(now_), ...Object.keys(before), ...removed])].sort();
  const touched = monolith
    ? []
    : names.filter(
        name =>
          removed.includes(name) ||
          published.includes(name) ||
          (previous !== null && now_[name] !== before[name]),
      );
  // What each changed subgraph's own change does to the API.
  const counts: Record<string, number> = Object.fromEntries(
    (version.subgraphDiffs ?? []).flatMap(diff =>
      diff.__typename === 'SubgraphDiffChanged'
        ? [[diff.subgraphVersion.serviceName, diff.changes?.edges.length ?? 0]]
        : [],
    ),
  );
  const subgraphs: VersionSubgraphRow[] = touched.map(name => {
    const gone = removed.includes(name) || now_[name] === undefined;
    const added = !gone && previous !== null && before[name] === undefined;
    const same = !gone && !added && now_[name] === before[name];
    return {
      name,
      change: gone
        ? { tone: 'danger', label: words.subgraph.removed }
        : added
          ? { tone: 'success', label: words.subgraph.added }
          : { tone: 'info', label: words.subgraph.updated },
      version: gone
        ? (commitsBefore[name] ?? '')
        : commitsBefore[name] && commitsBefore[name] !== commits[name]
          ? words.subgraph.moved(commitsBefore[name], commits[name] ?? '')
          : (commits[name] ?? ''),
      changes: gone
        ? words.subgraph.allRemoved
        : added
          ? words.subgraph.isNew
          : same
            ? words.subgraph.same
            : (counts[name] ?? 0) > 0
              ? words.subgraph.changes(counts[name]!)
              : words.subgraph.changed,
    };
  });
  const unchanged = monolith ? [] : names.filter(name => !touched.includes(name));

  const what = words.ledes.what(monolith, published);
  const title = !version.isComposable
    ? words.titles.didnt(serving)
    : first
      ? words.titles.first(monolith)
      : removed.length > 0
        ? words.titles.removed(removed, changesInWords(changes))
        : changes.length === 0
          ? words.titles.none
          : words.titles.changed(changesInWords(changes), live, published);
  const when = saidWhen(version.date, now);
  const did =
    removed.length > 0
      ? words.ledes.removed(author, removed, when)
      : version.origin.__typename === 'SchemaVersionPromoteOrigin'
        ? words.ledes.promoted(
            author,
            version.origin.targetSlug,
            shortId(version.origin.schemaVersionId),
            when,
          )
        : words.ledes.published(author, what, when);
  const then = !version.isComposable
    ? words.ledes.notServed
    : first
      ? words.ledes.nothingBefore
      : live
        ? words.ledes.since(monolith)
        : changes.length === 0 && compared
          ? words.ledes.same(compared)
          : undefined;

  const count = (list: readonly { kind: string }[]): Pick<StatGroupEntry, 'value' | 'caption'> => ({
    value: String(list.length),
    caption: list.length === 0 ? words.stats.none : words.stats.kinds(kindCount(list)),
  });
  const updated = subgraphs.filter(row => row.change.label === words.subgraph.updated).length;
  const stats: StatGroupEntry[] = [
    { label: words.stats.breaking, ...count(breaking) },
    { label: words.stats.dangerous, ...count(dangerous) },
    { label: words.stats.safe, ...count(safe) },
    ...(monolith
      ? []
      : [
          {
            label: words.stats.subgraphs,
            value: String(names.filter(name => now_[name] !== undefined).length),
            caption:
              removed.length > 0
                ? words.stats.removed(removed.length)
                : updated > 0
                  ? words.stats.updated(updated)
                  : words.stats.changes(subgraphs.length),
          },
        ]),
  ];
  const named = (list: typeof changes) =>
    list.map(change => ({ coordinate: coordinateOf(change.path), change: kindWords(change.kind) }));
  const groups: VersionChangeGroup[] = [
    ...(breaking.length > 0
      ? [
          {
            label: words.stats.breaking,
            count: breaking.length,
            changes: breaking.map(change => ({
              coordinate: coordinateOf(change.path),
              change: kindWords(change.kind),
              usage: change.isSafeBasedOnUsage ? words.noUsage : undefined,
            })),
          },
        ]
      : []),
    ...(dangerous.length > 0
      ? [{ label: words.stats.dangerous, count: dangerous.length, changes: named(dangerous) }]
      : []),
    ...(safe.length > 0
      ? [{ label: words.stats.safe, count: safe.length, changes: byKind(safe) }]
      : []),
  ];

  const graph = (name: string, reason: string, result: CheckGraph['result']): CheckGraph => ({
    id: name,
    name: name === 'default' ? words.graphs.defaultGraph : name,
    reason,
    result,
  });
  const status: FactEntry = !version.isComposable
    ? { label: words.facts.status, value: didnt.label, kind: 'status', tone: 'danger' }
    : live
      ? { label: words.facts.status, value: words.statuses.live, kind: 'status', tone: 'success' }
      : { label: words.facts.status, value: composes.label, kind: 'status', tone: 'neutral' };
  const origin = removed[0] ?? published[0];
  const facts: FactEntry[] = [
    status,
    ...(origin && !monolith
      ? [
          {
            label: words.facts.origin,
            value: words.facts.originOf(origin, commits[origin]),
            kind: 'label',
            icon: 'package',
          } as FactEntry,
        ]
      : []),
    { label: words.facts.author, value: author },
    ...(version.meta?.commit
      ? [
          {
            label: words.facts.commit,
            value: shortId(version.meta.commit),
            kind: 'code',
          } as FactEntry,
        ]
      : []),
    ...(compared
      ? [{ label: words.facts.compared, value: compared, kind: 'code' } as FactEntry]
      : []),
    {
      label: removed.length > 0 ? words.facts.removed : words.facts.published,
      value: whenOf(version.date, now),
    },
  ];

  const scene: VersionScene = {
    id,
    head: { title, lede: [did, then].filter(Boolean).join(' ') },
    composed: version.isComposable,
    live,
    compared: first ? undefined : compared,
    graphs: {
      defaultGraph: graph(
        'default',
        version.isComposable
          ? changes.length === 0
            ? words.graphs.noChanges
            : changesInWords(changes)
          : words.graphs.errors(Math.max(errors.length, 1)),
        version.isComposable ? composes : didnt,
      ),
      contracts: contracts.map(contract =>
        graph(
          contract.contractName,
          !contract.isComposable
            ? words.statuses.didnt
            : contract.hasSchemaChanges
              ? words.graphs.changes(contract.schemaChanges?.edges.length ?? 0)
              : words.graphs.noChanges,
          contract.isComposable ? composes : didnt,
        ),
      ),
    },
    stats: version.isComposable && !first ? stats : undefined,
    message: first ? words.firstMessage(monolith) : undefined,
    groups: version.isComposable && !first ? groups : [],
    errors: errors.length > 0 ? errors : undefined,
    subgraphs: first ? [] : subgraphs,
    subgraphsNote: first || unchanged.length === 0 ? undefined : words.unchanged(unchanged.length),
    facts,
    contracts:
      contracts.length > 0
        ? contracts.map(contract => ({
            label: contract.contractName,
            value: !contract.isComposable
              ? words.statuses.didnt
              : contract.hasSchemaChanges
                ? words.graphs.changed
                : words.graphs.noChanges,
            kind: 'status',
            tone: !contract.isComposable
              ? 'danger'
              : contract.hasSchemaChanges
                ? 'success'
                : 'neutral',
          }))
        : undefined,
    fileChanges: version.isComposable && !first ? toFileChanges(changes) : [],
  };

  const api = dedent(version.sdl);
  const supergraph = dedent(version.supergraph);
  return {
    scene,
    monolith,
    sdl: {
      api: { before: dedent(previous?.sdl) || api, after: api },
      supergraph: { before: dedent(previous?.supergraph) || supergraph, after: supergraph },
    },
    subgraphSdl: Object.fromEntries(
      names.map(name => {
        const after = now_[name] ?? '';
        return [name, { before: before[name] ?? after, after }];
      }),
    ),
    unchanged,
    subgraphVersions: { ...commitsBefore, ...commits },
    target: target.slug,
    composition: target.composition?.version.build,
    promoteTargets: target.project.targets.edges.map(({ node }) => ({
      value: node.slug,
      serves: node.latestValidSchemaVersion ? shortId(node.latestValidSchemaVersion.id) : undefined,
      composition: node.composition?.version.build,
    })),
  };
}

type Listed = SchemaVersionsTarget['schemaVersions']['edges'][number]['node'];

/** The newest version of a target that is what a scene of the Version page shows. */
export function versionIdFor(
  target: SchemaVersionsTarget | null | undefined,
  scene: string,
): string | undefined {
  const versions = (target?.schemaVersions.edges ?? []).map(edge => edge.node);
  const live = target?.latestValidSchemaVersion?.id;
  const finds: Record<string, (version: Listed) => boolean> = {
    live: version => version.id === live,
    'subgraph removed': version =>
      version.origin.__typename === 'SchemaVersionSubgraphRemoveOrigin',
    promoted: version => version.origin.__typename === 'SchemaVersionPromoteOrigin',
    'didn’t compose': version => !version.isComposable,
    'first that composes': version => version.isFirstComposableVersion,
    'no schema changes': version =>
      version.isComposable &&
      !version.isFirstComposableVersion &&
      (version.schemaChanges?.edges.length ?? 0) === 0,
  };
  const find = finds[scene];
  return find ? versions.find(find)?.id : undefined;
}
