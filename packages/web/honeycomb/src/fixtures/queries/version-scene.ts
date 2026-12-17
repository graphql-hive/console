import type { FactEntry } from '@graphql-hive/honeycomb-primitives';
import type { SchemaVersionQuery } from '../__generated__/graphql';
import type { VersionSubgraphRow } from '../../components/blocks/history/version-subgraphs';
import type { StatGroupEntry } from '../../components/blocks/stat-group/stat-group';
import type { CheckGraph } from '../../components/navigation/check-graph-menu/check-graph-menu';
import type { VersionChangeGroup, VersionScene } from '../history';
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
import {
  changesInWords,
  plural,
  shortId,
  whenOf,
  type SchemaVersionsTarget,
} from './schema-history';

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
};

const composes = { tone: 'neutral', label: 'Composes' } as const;
const didnt = { tone: 'danger', label: 'Didn’t compose' } as const;

/** "today at 14:02", "yesterday at 09:15" or "on 19 Nov": when something happened, in a sentence. */
const saidWhen = (date: string, now: Date) => {
  const day = dayLabel(date, now);
  return day === 'Today' || day === 'Yesterday'
    ? `${day.toLowerCase()} at ${timeOf(date)}`
    : `on ${dateOf(date)}`;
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
  const subgraphs: VersionSubgraphRow[] = touched.map(name => {
    const gone = removed.includes(name) || now_[name] === undefined;
    const added = !gone && previous !== null && before[name] === undefined;
    const same = !gone && !added && now_[name] === before[name];
    return {
      name,
      change: gone
        ? { tone: 'danger', label: 'Removed' }
        : added
          ? { tone: 'success', label: 'Added' }
          : { tone: 'info', label: 'Updated' },
      version: gone
        ? (commitsBefore[name] ?? '')
        : commitsBefore[name] && commitsBefore[name] !== commits[name]
          ? `${commitsBefore[name]} → ${commits[name]}`
          : (commits[name] ?? ''),
      changes: gone
        ? 'all types removed'
        : added
          ? 'new subgraph'
          : same
            ? 'no schema changes'
            : touched.length === 1 && changes.length > 0
              ? plural(changes.length, 'change')
              : 'schema changed',
    };
  });
  const unchanged = monolith ? [] : names.filter(name => !touched.includes(name));

  const what = monolith ? 'schema' : `${published.join(' and ') || 'a'} subgraph`;
  const title = !version.isComposable
    ? serving
      ? `Didn’t compose. ${serving} is still live.`
      : 'Didn’t compose.'
    : first
      ? `The first version that ${monolith ? 'is valid' : 'composes'}.`
      : removed.length > 0
        ? `Removed ${removed.join(' and ')}. ${changesInWords(changes)}.`
        : changes.length === 0
          ? 'No schema changes.'
          : `${live ? 'Live. ' : ''}${changesInWords(changes)}${
              published.length > 0 ? ` from ${published.join(' and ')}` : ''
            }.`;
  const did =
    removed.length > 0
      ? `${author} removed the ${removed.join(' and ')} subgraph ${saidWhen(version.date, now)}.`
      : version.origin.__typename === 'SchemaVersionPromoteOrigin'
        ? `${author} promoted ${version.origin.targetSlug}’s ${shortId(version.origin.schemaVersionId)} ${saidWhen(version.date, now)}.`
        : `${author} published the ${what} ${saidWhen(version.date, now)}.`;
  const then = !version.isComposable
    ? 'It isn’t served, and publishing a fix makes a new version.'
    : first
      ? 'There was nothing to compare it with.'
      : live
        ? `${monolith ? 'Clients' : 'Gateways'} have had this version since.`
        : changes.length === 0 && compared
          ? `What clients see is the same as in ${compared}.`
          : undefined;

  const count = (list: readonly { kind: string }[]): Pick<StatGroupEntry, 'value' | 'caption'> => ({
    value: String(list.length),
    caption: list.length === 0 ? 'none' : plural(kindCount(list), 'kind'),
  });
  const updated = subgraphs.filter(row => row.change.label === 'Updated').length;
  const stats: StatGroupEntry[] = [
    { label: 'Breaking changes', ...count(breaking) },
    { label: 'Dangerous changes', ...count(dangerous) },
    { label: 'Safe changes', ...count(safe) },
    ...(monolith
      ? []
      : [
          {
            label: 'Subgraphs',
            value: String(names.filter(name => now_[name] !== undefined).length),
            caption:
              removed.length > 0
                ? `${removed.length} removed`
                : updated > 0
                  ? `${updated} updated`
                  : plural(subgraphs.length, 'change'),
          },
        ]),
  ];
  const named = (list: typeof changes) =>
    list.map(change => ({ coordinate: coordinateOf(change.path), change: kindWords(change.kind) }));
  const groups: VersionChangeGroup[] = [
    ...(breaking.length > 0
      ? [
          {
            label: 'Breaking changes',
            count: breaking.length,
            changes: breaking.map(change => ({
              coordinate: coordinateOf(change.path),
              change: kindWords(change.kind),
              usage: change.isSafeBasedOnUsage ? 'no usage' : undefined,
            })),
          },
        ]
      : []),
    ...(dangerous.length > 0
      ? [{ label: 'Dangerous changes', count: dangerous.length, changes: named(dangerous) }]
      : []),
    ...(safe.length > 0
      ? [{ label: 'Safe changes', count: safe.length, changes: byKind(safe) }]
      : []),
  ];

  const graph = (name: string, reason: string, result: CheckGraph['result']): CheckGraph => ({
    id: name,
    name: name === 'default' ? 'Default graph' : name,
    reason,
    result,
  });
  const status: FactEntry = !version.isComposable
    ? { label: 'Status', value: didnt.label, kind: 'status', tone: 'danger' }
    : live
      ? { label: 'Status', value: 'Live', kind: 'status', tone: 'success' }
      : { label: 'Status', value: composes.label, kind: 'status', tone: 'neutral' };
  const origin = removed[0] ?? published[0];
  const facts: FactEntry[] = [
    status,
    ...(origin && !monolith
      ? [
          {
            label: 'Origin',
            value: commits[origin] ? `${origin}@${commits[origin]}` : origin,
            kind: 'label',
            icon: 'package',
          } as FactEntry,
        ]
      : []),
    { label: 'Author', value: author },
    ...(version.meta?.commit
      ? [{ label: 'Commit', value: shortId(version.meta.commit), kind: 'code' } as FactEntry]
      : []),
    ...(compared ? [{ label: 'Compared with', value: compared, kind: 'code' } as FactEntry] : []),
    { label: removed.length > 0 ? 'Removed' : 'Published', value: whenOf(version.date, now) },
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
            ? 'No changes'
            : changesInWords(changes)
          : plural(Math.max(errors.length, 1), 'error'),
        version.isComposable ? composes : didnt,
      ),
      contracts: contracts.map(contract =>
        graph(
          contract.contractName,
          !contract.isComposable
            ? 'Didn’t compose'
            : contract.hasSchemaChanges
              ? plural(contract.schemaChanges?.edges.length ?? 0, 'change')
              : 'No changes',
          contract.isComposable ? composes : didnt,
        ),
      ),
    },
    stats: version.isComposable && !first ? stats : undefined,
    message: first
      ? `Changes show from the next version on. ${
          monolith ? 'Schema shows' : 'Subgraphs, API schema and Supergraph show'
        } this one in full.`
      : undefined,
    groups: version.isComposable && !first ? groups : [],
    errors: errors.length > 0 ? errors : undefined,
    subgraphs: first ? [] : subgraphs,
    subgraphsNote:
      first || unchanged.length === 0
        ? undefined
        : `${plural(unchanged.length, 'subgraph')} didn’t change.`,
    facts,
    contracts:
      contracts.length > 0
        ? contracts.map(contract => ({
            label: contract.contractName,
            value: !contract.isComposable
              ? 'Didn’t compose'
              : contract.hasSchemaChanges
                ? 'Changed'
                : 'No changes',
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
