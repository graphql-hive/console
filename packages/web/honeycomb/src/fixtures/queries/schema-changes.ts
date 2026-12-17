import type { FileChange } from '../../components/blocks/history/file-changes';
import type { SchemaChange } from '../../components/data/schema-changes/schema-changes';

/** "User.reviews(first:)": a change's path as a schema coordinate. */
export const coordinateOf = (path: readonly string[] | null | undefined) =>
  !path || path.length === 0
    ? 'schema'
    : path.length < 3
      ? path.join('.')
      : `${path[0]}.${path[1]}(${path[2]}:)`;

/** "Field removed", "Fields added": a change kind in words, for one change or several. */
export function kindWords(kind: string, count = 1): string {
  const words = kind.toLowerCase().split('_');
  const noun = words.length - 2;
  const said = words.map((word, index) =>
    count > 1 && index === noun
      ? word.endsWith('y')
        ? `${word.slice(0, -1)}ies`
        : `${word}s`
      : word,
  );
  const text = said.join(' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const numbers = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** "two" for 2, and the digits from ten on. */
export const numberWord = (count: number) => numbers[count] ?? String(count);

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Nadia" for "Nadia Okafor": how the pages name a person in a sentence. */
export const firstName = (name: string | null | undefined) => name?.split(' ')[0] ?? 'Someone';

type Change = { kind: string; path?: readonly string[] | null; severityLevel?: string };

/** How many kinds of change a list has: "2 kinds". */
export const kindCount = (changes: readonly Change[]) => new Set(changes.map(one => one.kind)).size;

/** Changes of one kind as one row: "3 · Fields added". A kind with one change names its coordinate. */
export function byKind(changes: readonly Change[]): SchemaChange[] {
  const kinds = [...new Set(changes.map(one => one.kind))];
  return kinds.map(kind => {
    const these = changes.filter(one => one.kind === kind);
    return these.length === 1
      ? { coordinate: coordinateOf(these[0]!.path), change: kindWords(kind) }
      : { coordinate: String(these.length), change: kindWords(kind, these.length) };
  });
}

const statuses = {
  BREAKING: { tone: 'danger', label: 'Breaking' },
  DANGEROUS: { tone: 'warning', label: 'Dangerous' },
  SAFE: { tone: 'success', label: 'Safe' },
} as const;

/** One row per changed coordinate, for the list beside a schema diff. */
export function toFileChanges(changes: readonly Change[]): FileChange[] {
  const seen = new Set<string>();
  return changes.flatMap(change => {
    const coordinate = coordinateOf(change.path);
    if (seen.has(coordinate)) {
      return [];
    }
    seen.add(coordinate);
    const level = (change.severityLevel ?? 'SAFE') as keyof typeof statuses;
    return [{ coordinate, status: statuses[level] ?? statuses.SAFE }];
  });
}

/** SDL as it was published, without the indentation it was written with. Lines keep their numbers. */
export function dedent(sdl: string | null | undefined): string {
  const lines = (sdl ?? '').split('\n');
  const depths = lines.filter(line => line.trim() !== '').map(line => line.search(/\S/));
  const depth = depths.length > 0 ? Math.min(...depths) : 0;
  return lines.map(line => line.slice(depth)).join('\n');
}

type Schemas = {
  edges: readonly { node: { __typename: string; service?: string | null; source: string } }[];
};

/** The SDL each subgraph has in a version, by its name. A Monolith's one schema is under "schema". */
export const sourcesOf = (schemas: Schemas | null | undefined) =>
  Object.fromEntries(
    (schemas?.edges ?? []).map(({ node }) => [node.service ?? 'schema', dedent(node.source)]),
  );
