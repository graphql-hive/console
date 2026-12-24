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
import { useEditorActions } from '../editor/editor-actions-context';
import { editorActions } from '../editor/format';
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
  /** A header in a group above has this name, so that one is sent. */
  replaced: boolean;
  labels: HeadersEditorLabels;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
};

// One of the person's own headers. Its last button is Remove, which the editor moves focus by.
const HeaderRow = ({ row, replaced, labels, onChange, onRemove }: HeaderRowProps) => {
  const field = [styles.field, row.enabled ? '' : styles.off, replaced ? styles.replacedField : '']
    .filter(Boolean)
    .join(' ');
  return (
    <Row gap={1.5} render={<div title={replaced ? labels.replaced : undefined} />}>
      <Toggle
        aria-label={labels.send(row.name.trim())}
        checked={row.enabled}
        onCheckedChange={enabled => onChange({ enabled })}
      />
      <div className={field}>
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
      <div className={field}>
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
      <Button
        iconOnly
        variant="ghost"
        size="xs"
        icon="x"
        label={labels.remove}
        onClick={onRemove}
      />
    </Row>
  );
};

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

type HeaderGroupProps = {
  title: string;
  pairs: HeaderPair[];
  onChange: (pairs: HeaderPair[]) => void;
  /** Headers in the groups above, which take the place of one here with the same name. */
  over: readonly HeaderPair[];
  labels: HeadersEditorLabels;
};

// One group of headers the person writes, as rows or as JSON. The JSON holds the pairs that are on.
const HeaderGroup = ({ title, pairs, onChange, over, labels }: HeaderGroupProps) => {
  const actions = useEditorActions(editorActions);
  const [mode, setMode] = useState<Mode>('kv');
  const [rows, setRows] = useState<Row[]>(() =>
    pairs.length ? pairs.map((pair, id) => ({ ...pair, id })) : [blank(0)],
  );
  const [rawText, setRawText] = useState('');
  const [rawError, setRawError] = useState<string>();

  // Stable, ever-increasing row ids so React keeps input focus across
  // edits/removals. Only ever bumped inside event handlers, never during render.
  const nextId = useRef(rows.length);

  const commitRows = (next: Row[]) => {
    setRows(next);
    onChange(rowsToPairs(next));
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
      onChange(withOff(parseRawHeaders(text, labels)));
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
      const next = withOff(parseRawHeaders(rawText, labels));
      onChange(next);
      const fresh = next.map(pair => ({ ...pair, id: nextId.current++ }));
      setRows(fresh.length ? fresh : [blank(nextId.current++)]);
      setRawError(undefined);
      setMode('kv');
    } catch (error) {
      setRawError(error instanceof Error ? error.message : labels.invalid);
    }
  };

  // A removed row takes its button with it. The focus goes to the row that moves up into its
  // place, or to Add after the last one.
  const rowsBox = useRef<HTMLDivElement>(null);
  const removeAt = (index: number, id: number) => {
    flushSync(() => removeRow(id));
    const buttons = rowsBox.current?.children[index]?.querySelectorAll('button');
    buttons?.[buttons.length - 1]?.focus();
  };

  return (
    <div className={styles.group} role="group" aria-label={title}>
      <div className={styles.header}>
        <div className={styles.title}>{title}</div>
        <SegmentedControl
          size="sm"
          aria-label={labels.editAs(title)}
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
              replaced={row.enabled && isReplaced(row.name, over)}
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
          label={labels.jsonLabel(title)}
          error={rawError}
          actions={actions}
        />
      )}
    </div>
  );
};

export type HeadersEditorProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<HeadersEditorLabels>;
};

/**
 * The headers an operation is sent with, in three groups: the document's own, the person's own for
 * every document, and the ones the host provides. The first two can be edited, removed and turned
 * off, as rows or as JSON; provided headers can only be turned off. A header is struck through while
 * one in a group above has its name, since that one is sent in its place.
 */
export const HeadersEditor = ({ labels: own }: HeadersEditorProps = {}) => {
  const labels = useLabels('headersEditor', own);
  const {
    activeDocumentId,
    headers,
    setHeaders,
    customHeaders,
    setCustomHeaders,
    providedHeaders,
    providedHeadersOff,
    setProvidedHeaderEnabled,
  } = useAppPick(
    'activeDocumentId',
    'headers',
    'setHeaders',
    'customHeaders',
    'setCustomHeaders',
    'providedHeaders',
    'providedHeadersOff',
    'setProvidedHeaderEnabled',
  );

  const provided = Object.entries(providedHeaders);
  const yours = [...customHeaders, ...headers];

  return (
    <div className={styles.container}>
      {/* Keyed by document, so another document's headers start from its own rows. */}
      <HeaderGroup
        key={activeDocumentId}
        title={labels.documentTitle}
        pairs={headers}
        onChange={setHeaders}
        over={[]}
        labels={labels}
      />
      <HeaderGroup
        title={labels.everyDocumentTitle}
        pairs={customHeaders}
        onChange={setCustomHeaders}
        over={headers}
        labels={labels}
      />

      {provided.length ? (
        <div className={styles.group} role="group" aria-label={labels.provided}>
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
                  replaced={on && isReplaced(name, yours)}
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
