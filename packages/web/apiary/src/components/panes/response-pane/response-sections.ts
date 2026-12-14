import type {
  DenseTableCell,
  DenseTableColumn,
  DenseTableRow,
} from '@graphql-hive/honeycomb-primitives';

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

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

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

const fieldColumns: DenseTableColumn[] = [
  { key: 'field', header: 'Field', width: FIELD_WIDTH },
  { key: 'value', header: 'Value' },
];

const listSection = (title: string, items: unknown[]): ResponseSection => {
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
      for (const [path, nested] of lists) add(path, countOf(nested.length, 'item', 'items'));
    } else {
      add('value', cell(item));
    }

    return { key: String(index), cells };
  });

  return {
    title,
    detail: countOf(items.length, 'item', 'items'),
    columns: [...columns.values()],
    rows,
  };
};

const objectSections = (title: string, record: Json): ResponseSection[] => {
  const { leaves, lists } = flatten(record);
  const own: ResponseSection[] =
    leaves.length > 0
      ? [{ title, detail: '1 object', columns: fieldColumns, rows: fieldRows(leaves) }]
      : [];

  return [...own, ...lists.map(([path, items]) => listSection(`${title}.${path}`, items))];
};

const errorSection = (errors: readonly unknown[]): ResponseSection => {
  return {
    title: 'errors',
    detail: countOf(errors.length, 'error', 'errors'),
    columns: [
      { key: 'message', header: 'Message' },
      { key: 'path', header: 'Path', width: 96 },
      { key: 'code', header: 'Code', width: 96 },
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
export const responseSections = (result: unknown): ResponseSection[] => {
  if (!isRecord(result)) return [];

  const errors = Array.isArray(result.errors) ? result.errors : [];
  const sections: ResponseSection[] = errors.length > 0 ? [errorSection(errors)] : [];

  if (!isRecord(result.data)) return sections;

  const root: Flat['leaves'] = [];
  const nested: ResponseSection[] = [];

  for (const [key, value] of Object.entries(result.data)) {
    if (isRecord(value) && Object.keys(value).length > 0)
      nested.push(...objectSections(key, value));
    else if (isObjectList(value)) nested.push(listSection(key, value));
    else root.push([key, value]);
  }

  if (root.length > 0) {
    sections.push({
      title: 'data',
      detail: errors.length > 0 ? 'what did come back' : '1 object',
      columns: fieldColumns,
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

/** Subscription events as one table: when each arrived, then a column per field it carried. */
export const eventsTable = (
  events: readonly { at: number; result: string }[],
  time: (at: number) => string,
): Pick<ResponseSection, 'title' | 'columns' | 'rows'> => {
  const paths: string[] = [];
  const rows = events.map((event, index) => {
    const cells: Record<string, DenseTableCell> = { received: time(event.at) };
    for (const [path, value] of eventLeaves(event.result)) {
      if (!paths.includes(path)) paths.push(path);
      cells[path] = path === 'errors' ? { kind: 'error', value: String(value) } : cell(value);
    }
    return { key: `${event.at}-${events.length - index}`, cells };
  });

  return {
    title: (events[0] && eventRoot(events[0].result)) ?? 'Events',
    columns: [
      { key: 'received', header: 'Received', width: 86 },
      ...paths.slice(0, EVENT_COLUMN_LIMIT).map(path => ({ key: path, header: path })),
    ],
    rows,
  };
};
