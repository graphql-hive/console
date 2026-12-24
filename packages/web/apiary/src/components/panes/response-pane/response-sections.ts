import type {
  DenseTableCell,
  DenseTableColumn,
  DenseTableRow,
} from '@graphql-hive/honeycomb-primitives';
import { defaultResponsePaneLabels, type ResponsePaneLabels } from './response-pane.labels';

export type ResponseSection = {
  /** The path of the object or list in the response, such as `product.reviews`. */
  title: string;
  detail: string;
  columns: DenseTableColumn[];
  rows: DenseTableRow[];
};

const FIELD_WIDTH = 172;

type Json = Record<string, unknown>;

type Flat = {
  leaves: [path: string, value: unknown][];
  lists: [path: string, items: unknown[]][];
};

const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isObjectList = (value: unknown): value is unknown[] =>
  Array.isArray(value) && value.some(isRecord);

const cell = (value: unknown): DenseTableCell => {
  if (typeof value === 'string') return { kind: 'string', value: JSON.stringify(value) };
  if (typeof value === 'number') return { kind: 'number', value: String(value) };
  if (typeof value === 'boolean' || value === null)
    return { kind: 'keyword', value: String(value) };
  return JSON.stringify(value) ?? '';
};

// Nested objects become dotted paths. Lists of objects are left for a table of their own.
const flatten = (record: Json, prefix = '', flat: Flat = { leaves: [], lists: [] }): Flat => {
  for (const [key, value] of Object.entries(record)) {
    const path = prefix + key;
    if (isRecord(value) && Object.keys(value).length > 0) flatten(value, `${path}.`, flat);
    else if (isObjectList(value)) flat.lists.push([path, value]);
    else flat.leaves.push([path, value]);
  }
  return flat;
};

const fieldRows = (leaves: Flat['leaves']): DenseTableRow[] =>
  leaves.map(([path, value]) => ({ key: path, cells: { field: path, value: cell(value) } }));

const fieldColumns = (labels: ResponsePaneLabels): DenseTableColumn[] => [
  { key: 'field', header: labels.fieldColumn, width: FIELD_WIDTH },
  { key: 'value', header: labels.valueColumn },
];

const listSection = (
  title: string,
  items: unknown[],
  labels: ResponsePaneLabels,
): ResponseSection => {
  const columns = new Map<string, DenseTableColumn>();

  const rows = items.map((item, index): DenseTableRow => {
    const cells: Record<string, DenseTableCell> = {};
    const add = (path: string, value: DenseTableCell) => {
      if (!columns.has(path)) columns.set(path, { key: path, header: path });
      cells[path] = value;
    };

    if (isRecord(item)) {
      const { leaves, lists } = flatten(item);
      for (const [path, value] of leaves) add(path, cell(value));
      for (const [path, nested] of lists) add(path, labels.items(nested.length));
    } else {
      add('value', cell(item));
    }

    return { key: String(index), cells };
  });

  return {
    title,
    detail: labels.items(items.length),
    columns: [...columns.values()],
    rows,
  };
};

const objectSections = (
  title: string,
  record: Json,
  labels: ResponsePaneLabels,
): ResponseSection[] => {
  const { leaves, lists } = flatten(record);
  const own: ResponseSection[] =
    leaves.length > 0
      ? [
          {
            title,
            detail: labels.oneObject,
            columns: fieldColumns(labels),
            rows: fieldRows(leaves),
          },
        ]
      : [];

  return [...own, ...lists.map(([path, items]) => listSection(`${title}.${path}`, items, labels))];
};

const errorSection = (errors: readonly unknown[], labels: ResponsePaneLabels): ResponseSection => {
  return {
    title: 'errors',
    detail: labels.errors(errors.length),
    columns: [
      { key: 'message', header: labels.messageColumn },
      { key: 'path', header: labels.pathColumn, width: 96 },
      { key: 'code', header: labels.codeColumn, width: 96 },
    ],
    rows: errors.map((error, index) => {
      const { message, path, extensions } = isRecord(error) ? error : { message: error };
      const code = isRecord(extensions) ? extensions.code : undefined;

      return {
        key: String(index),
        cells: {
          message: typeof message === 'string' ? message : (JSON.stringify(message) ?? ''),
          path: Array.isArray(path) ? path.join('.') : '',
          code: typeof code === 'string' ? code : '',
        },
      };
    }),
  };
};

/**
 * A response as tables: its errors, then one table per object or list of objects in its data. Fields
 * that sit straight on `data` share a table named `data`.
 */
export const responseSections = (
  result: unknown,
  labels: ResponsePaneLabels = defaultResponsePaneLabels,
): ResponseSection[] => {
  if (!isRecord(result)) return [];

  const errors = Array.isArray(result.errors) ? result.errors : [];
  const sections: ResponseSection[] = errors.length > 0 ? [errorSection(errors, labels)] : [];

  if (!isRecord(result.data)) return sections;

  const root: Flat['leaves'] = [];
  const nested: ResponseSection[] = [];

  for (const [key, value] of Object.entries(result.data)) {
    if (isRecord(value) && Object.keys(value).length > 0)
      nested.push(...objectSections(key, value, labels));
    else if (isObjectList(value)) nested.push(listSection(key, value, labels));
    else root.push([key, value]);
  }

  if (root.length > 0) {
    sections.push({
      title: 'data',
      detail: errors.length > 0 ? labels.partialData : labels.oneObject,
      columns: fieldColumns(labels),
      rows: fieldRows(root),
    });
  }

  return [...sections, ...nested];
};

/** The rows with `term` in any cell, whatever its case. Every row when there is no term. */
export const findRows = (rows: readonly DenseTableRow[], term: string) => {
  const wanted = term.trim().toLowerCase();
  if (wanted === '') return rows;
  return rows.filter(row =>
    Object.values(row.cells).some(value =>
      (typeof value === 'string' ? value : value.value).toLowerCase().includes(wanted),
    ),
  );
};

const EVENT_COLUMN_LIMIT = 6;

// The root field of a subscription event, when it has just the one.
const eventRoot = (result: string): string | undefined => {
  try {
    const parsed: unknown = JSON.parse(result);
    const data = isRecord(parsed) && isRecord(parsed.data) ? parsed.data : {};
    const names = Object.keys(data);
    return names.length === 1 ? names[0] : undefined;
  } catch {
    return undefined;
  }
};

const eventLeaves = (result: string): Flat['leaves'] => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(result);
  } catch {
    return [['event', result]];
  }
  if (!isRecord(parsed)) return [['event', parsed]];

  const data = isRecord(parsed.data) ? parsed.data : {};
  const roots = Object.values(data);
  // One root field holding an object is the usual shape, and its name would only repeat.
  const root = roots.length === 1 && isRecord(roots[0]) ? roots[0] : data;
  const flat = flatten(root);
  const leaves: Flat['leaves'] = [...flat.leaves, ...flat.lists];
  if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
    const messages = parsed.errors.map(error =>
      isRecord(error) && typeof error.message === 'string' ? error.message : JSON.stringify(error),
    );
    leaves.push(['errors', messages.join('; ')]);
  }
  return leaves;
};

type ReadEvent = {
  key: string;
  root?: string;
  paths: string[];
  cells: Record<string, DenseTableCell>;
};

// An event is read once, when it is first drawn: a stream's next event then costs one parse,
// not one per event so far. The key stays with the event as older ones drop off the end.
const readEvents = new WeakMap<object, ReadEvent>();
let eventsRead = 0;

const readEvent = (event: { at: number; result: string }): ReadEvent => {
  let kept = readEvents.get(event);
  if (!kept) {
    const paths: string[] = [];
    const cells: ReadEvent['cells'] = {};
    for (const [path, value] of eventLeaves(event.result)) {
      paths.push(path);
      cells[path] = path === 'errors' ? { kind: 'error', value: String(value) } : cell(value);
    }
    eventsRead += 1;
    kept = { key: `${event.at}-${eventsRead}`, root: eventRoot(event.result), paths, cells };
    readEvents.set(event, kept);
  }
  return kept;
};

/** Subscription events as one table: when each arrived, then a column per field it carried. */
export const eventsTable = (
  events: readonly { at: number; result: string }[],
  time: (at: number) => string,
  labels: ResponsePaneLabels = defaultResponsePaneLabels,
): Pick<ResponseSection, 'title' | 'columns' | 'rows'> => {
  const paths: string[] = [];
  const seen = new Set<string>();
  const rows = events.map(event => {
    const read = readEvent(event);
    for (const path of read.paths) {
      if (!seen.has(path)) {
        seen.add(path);
        paths.push(path);
      }
    }
    return { key: read.key, cells: { received: time(event.at), ...read.cells } };
  });

  return {
    title: (events[0] && readEvent(events[0]).root) ?? labels.eventsTitle,
    columns: [
      { key: 'received', header: labels.receivedColumn, width: 86 },
      ...paths.slice(0, EVENT_COLUMN_LIMIT).map(path => ({ key: path, header: path })),
    ],
    rows,
  };
};
