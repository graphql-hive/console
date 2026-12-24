import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import JSON5 from 'json5';
import {
  Button,
  Input,
  Row,
  SegmentedControl,
  Stack,
  Toggle,
} from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import type { HeaderPair } from '../../../store';
import { isReplaced } from '../../../store/execution/sent-headers';
import { Json5Field } from '../json5-field/json5-field';
import type { HeadersEditorLabels } from './headers-editor.labels';
import { headersEditorStyles as styles } from './headers-editor.css';

type Row = HeaderPair & { id: number };
type Mode = 'kv' | 'raw';

const blank = (id: number): Row => ({ id, name: '', value: '', enabled: true });

// A row with nothing typed in it is the editor's own, not a header to keep.
const rowsToPairs = (rows: Row[]): HeaderPair[] =>
  rows
    .filter(row => row.name.trim() !== '' || row.value !== '')
    .map(({ name, value, enabled }) => ({ name, value, enabled }));

// The JSON is what gets sent, so it holds the pairs that are on.
const pairsToRecord = (pairs: HeaderPair[]): Record<string, string> => {
  const record: Record<string, string> = {};
  for (const { name, value, enabled } of pairs) {
    if (enabled && name.trim()) record[name.trim()] = value;
  }
  return record;
};

const recordToPairs = (record: Record<string, string>): HeaderPair[] =>
  Object.entries(record).map(([name, value]) => ({ name, value, enabled: true }));

/**
 * Coerce arbitrary parsed JSON5 into a flat string->string header map. Parsed as
 * JSON5 (a superset of JSON) to match the editor's json5 highlighting, so
 * unquoted keys, trailing commas, and comments are accepted. Throws when the
 * shape is not an object of primitive values.
 */
const parseRawHeaders = (
  text: string,
  labels: Pick<HeadersEditorLabels, 'notObject' | 'notString'>,
): Record<string, string> => {
  const trimmed = text.trim();
  if (!trimmed) return {};
  const parsed: unknown = JSON5.parse(trimmed);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(labels.notObject);
  }
  const record: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === 'object' && value !== null) {
      throw new Error(labels.notString);
    }
    record[key] = String(value);
  }
  return record;
};

type HeaderRowProps = {
  row: Row;
  labels: HeadersEditorLabels;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
};

// One of the person's own headers. Its last button is Remove, which the editor moves focus by.
const HeaderRow = ({ row, labels, onChange, onRemove }: HeaderRowProps) => (
  <Row gap={1.5}>
    <Toggle
      aria-label={labels.send(row.name.trim())}
      checked={row.enabled}
      onCheckedChange={enabled => onChange({ enabled })}
    />
    <div className={row.enabled ? styles.field : `${styles.field} ${styles.off}`}>
      <Input
        size="sm"
        code
        name={`header-key-${row.id}`}
        aria-label={labels.nameLabel}
        autoComplete="off"
        placeholder={labels.namePlaceholder}
        value={row.name}
        onChange={e => onChange({ name: e.target.value })}
      />
    </div>
    <div className={row.enabled ? styles.field : `${styles.field} ${styles.off}`}>
      <Input
        size="sm"
        code
        name={`header-value-${row.id}`}
        aria-label={labels.valueLabel}
        autoComplete="off"
        placeholder={labels.valuePlaceholder}
        value={row.value}
        onChange={e => onChange({ value: e.target.value })}
      />
    </div>
    <Button iconOnly variant="ghost" size="xs" icon="x" label={labels.remove} onClick={onRemove} />
  </Row>
);

type ProvidedHeaderRowProps = {
  name: string;
  value: string;
  on: boolean;
  /** One of the person's own headers has this name, so theirs is sent. */
  replaced: boolean;
  labels: HeadersEditorLabels;
  onEnabledChange: (enabled: boolean) => void;
};

const ProvidedHeaderRow = ({
  name,
  value,
  on,
  replaced,
  labels,
  onEnabledChange,
}: ProvidedHeaderRowProps) => {
  const text = replaced
    ? `${styles.providedText} ${styles.replaced}`
    : on
      ? styles.providedText
      : `${styles.providedText} ${styles.providedOff}`;
  return (
    <Row gap={1.5} render={<div title={replaced ? labels.replaced : undefined} />}>
      <Toggle aria-label={labels.send(name)} checked={on} onCheckedChange={onEnabledChange} />
      <div className={text}>{name}</div>
      <div className={text}>{value}</div>
    </Row>
  );
};

export type HeadersEditorProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<HeadersEditorLabels>;
};

/**
 * The headers every operation is sent with, in two groups. The person's own can be edited, removed
 * and turned off, as rows or as JSON; the JSON holds the ones that are on. The headers the host
 * provides can only be turned off, and one is struck through while one of the person's own has its
 * name.
 */
export const HeadersEditor = ({ labels: own }: HeadersEditorProps = {}) => {
  const labels = useLabels('headersEditor', own);
  const {
    customHeaders,
    setCustomHeaders,
    providedHeaders,
    providedHeadersOff,
    setProvidedHeaderEnabled,
  } = useAppPick(
    'customHeaders',
    'setCustomHeaders',
    'providedHeaders',
    'providedHeadersOff',
    'setProvidedHeaderEnabled',
  );

  const [mode, setMode] = useState<Mode>('kv');
  const [rows, setRows] = useState<Row[]>(() =>
    customHeaders.length ? customHeaders.map((pair, id) => ({ ...pair, id })) : [blank(0)],
  );
  const [rawText, setRawText] = useState('');
  const [rawError, setRawError] = useState<string>();

  // Stable, ever-increasing row ids so React keeps input focus across
  // edits/removals. Only ever bumped inside event handlers, never during render.
  const nextId = useRef(rows.length);

  const commitRows = (next: Row[]) => {
    setRows(next);
    setCustomHeaders(rowsToPairs(next));
  };

  const updateRow = (id: number, patch: Partial<Row>) =>
    commitRows(rows.map(row => (row.id === id ? { ...row, ...patch } : row)));

  const addRow = () => commitRows([...rows, blank(nextId.current++)]);

  const removeRow = (id: number) => {
    const next = rows.filter(row => row.id !== id);
    commitRows(next.length ? next : [blank(nextId.current++)]);
  };

  // The pairs that are off are not in the JSON, so they are carried past it.
  const withOff = (record: Record<string, string>) => [
    ...recordToPairs(record),
    ...rowsToPairs(rows).filter(pair => !pair.enabled),
  ];

  const onRawChange = (text: string) => {
    setRawText(text);
    try {
      setCustomHeaders(withOff(parseRawHeaders(text, labels)));
      setRawError(undefined);
    } catch (error) {
      // Keep the last valid headers in the store; just flag the text.
      setRawError(error instanceof Error ? error.message : labels.invalid);
    }
  };

  const toggleMode = () => {
    if (mode === 'kv') {
      setRawText(JSON.stringify(pairsToRecord(rowsToPairs(rows)), null, 2));
      setRawError(undefined);
      setMode('raw');
      return;
    }
    // Only switch to rows when the raw JSON is valid; otherwise stay put.
    try {
      const pairs = withOff(parseRawHeaders(rawText, labels));
      setCustomHeaders(pairs);
      const fresh = pairs.map(pair => ({ ...pair, id: nextId.current++ }));
      setRows(fresh.length ? fresh : [blank(nextId.current++)]);
      setRawError(undefined);
      setMode('kv');
    } catch (error) {
      setRawError(error instanceof Error ? error.message : labels.invalid);
    }
  };

  const provided = Object.entries(providedHeaders);

  // A removed row takes its button with it. The focus goes to the row that moves up into its
  // place, or to Add after the last one.
  const rowsBox = useRef<HTMLDivElement>(null);
  const removeAt = (index: number, id: number) => {
    flushSync(() => removeRow(id));
    const buttons = rowsBox.current?.children[index]?.querySelectorAll('button');
    buttons?.[buttons.length - 1]?.focus();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.title}>{labels.title}</div>
        <SegmentedControl
          size="sm"
          aria-label={labels.editAs}
          value={mode}
          onValueChange={next => {
            if (next !== mode) toggleMode();
          }}
          options={[
            { value: 'kv', label: labels.rows, icon: 'list', iconOnly: true },
            { value: 'raw', label: labels.json, icon: 'code', iconOnly: true },
          ]}
        />
      </div>

      {mode === 'kv' ? (
        <Stack gap={1.5} render={<div ref={rowsBox} />}>
          {rows.map((row, index) => (
            <HeaderRow
              key={row.id}
              row={row}
              labels={labels}
              onChange={patch => updateRow(row.id, patch)}
              onRemove={() => removeAt(index, row.id)}
            />
          ))}
          <div className={styles.addButton}>
            <Button size="sm" icon="plus" onClick={addRow}>
              {labels.add}
            </Button>
          </div>
        </Stack>
      ) : (
        <Json5Field
          value={rawText}
          onChange={onRawChange}
          label={labels.jsonLabel}
          error={rawError}
        />
      )}

      {provided.length ? (
        <div className={styles.provided}>
          <div className={styles.title}>{labels.provided}</div>
          <Stack gap={1.5}>
            {provided.map(([name, value]) => {
              const on = !providedHeadersOff.includes(name);
              return (
                <ProvidedHeaderRow
                  key={name}
                  name={name}
                  value={value}
                  on={on}
                  replaced={on && isReplaced(name, customHeaders)}
                  labels={labels}
                  onEnabledChange={enabled => setProvidedHeaderEnabled(name, enabled)}
                />
              );
            })}
          </Stack>
        </div>
      ) : null}
    </div>
  );
};
