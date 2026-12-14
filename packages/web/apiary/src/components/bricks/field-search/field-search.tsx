import { useMemo, useState } from 'react';
import { Button, MenuSectionHead, Popover, SearchField } from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { scope } from '../../../theme/scope';
import {
  composeSearch,
  type AddableMatch,
  type ElsewhereMatch,
  type PickedMatch,
} from '../editor/codemirror/compose-search';
import { fieldSearchStyles as styles } from './field-search.css';

type Row =
  | { kind: 'picked'; match: PickedMatch }
  | { kind: 'addable'; match: AddableMatch }
  | { kind: 'elsewhere'; match: ElsewhereMatch };

const NONE = { picked: [], addable: [], elsewhere: [] };

/**
 * Finds a field for the operation the caret is in, from a button in the Compose view's control
 * row: the fields it already picks, to jump to, the fields that can be added where it stands, and
 * the fields anywhere else in the schema, which are added with the path that reaches them.
 */
export const FieldSearch = () => {
  const schema = useAppStore.use.schema();
  const query = useAppStore.use.query();
  const cursor = useAppStore.use.cursor();
  const revealAt = useAppStore.use.revealAt();
  const toggleField = useAppStore.use.toggleField();

  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [active, setActive] = useState(0);

  const found = useMemo(
    () => (schema && open ? composeSearch({ query, schema, cursor, term }) : NONE),
    [schema, open, query, cursor, term],
  );
  const rows: Row[] = [
    ...found.picked.map(match => ({ kind: 'picked' as const, match })),
    ...found.addable.map(match => ({ kind: 'addable' as const, match })),
    ...found.elsewhere.map(match => ({ kind: 'elsewhere' as const, match })),
  ];
  const current = Math.min(active, rows.length - 1);

  const close = () => {
    setOpen(false);
    setTerm('');
    setActive(0);
  };

  const choose = (row: Row | undefined) => {
    if (!row) return;
    if (row.kind === 'picked') revealAt(row.match.pos);
    else toggleField(row.match.target);
    close();
  };

  const rowAt = (row: Row, index: number) => (
    <button
      key={`${row.kind} ${row.match.coordinate} ${index}`}
      type="button"
      className={index === current ? `${styles.row} ${styles.rowActive}` : styles.row}
      onMouseEnter={() => setActive(index)}
      onClick={() => choose(row)}
    >
      <span className={styles.name}>{row.match.name}</span>
      <span className={styles.where}>
        {row.match.coordinate}&nbsp;&nbsp;{row.match.typeLabel}
      </span>
      <span className={styles.action}>
        {row.kind === 'picked'
          ? `picked, line ${row.match.line}`
          : row.kind === 'addable'
            ? 'Add'
            : 'Go to'}
      </span>
    </button>
  );

  let body;
  if (term.trim() === '') {
    body = <div className={styles.message}>Type the name of a field.</div>;
  } else if (rows.length === 0) {
    body = <div className={styles.message}>No field of the schema matches.</div>;
  } else {
    body = (
      <>
        {found.picked.length > 0 ? <MenuSectionHead>In this operation</MenuSectionHead> : null}
        {found.picked.map((match, index) => rowAt({ kind: 'picked', match }, index))}
        {found.addable.length > 0 ? <MenuSectionHead>Can be added here</MenuSectionHead> : null}
        {found.addable.map((match, index) =>
          rowAt({ kind: 'addable', match }, found.picked.length + index),
        )}
        {found.elsewhere.length > 0 ? (
          <MenuSectionHead>Elsewhere in the schema</MenuSectionHead>
        ) : null}
        {found.elsewhere.map((match, index) =>
          rowAt({ kind: 'elsewhere', match }, found.picked.length + found.addable.length + index),
        )}
        <div className={styles.foot}>Enter adds the field at its place in the operation.</div>
      </>
    );
  }

  return (
    <Popover
      label="Find a field"
      open={open}
      onOpenChange={next => (next ? setOpen(true) : close())}
      trigger={
        <Button
          iconOnly
          variant="secondary"
          size="sm"
          icon="magnifying-glass"
          label="Find a field"
        />
      }
    >
      {/* The popover is drawn outside the pane, so what it holds needs the scope again. */}
      <div {...scope} className={styles.panel}>
        <SearchField
          variant="inset"
          label="Find a field"
          clearLabel="Clear"
          placeholder="Find a field"
          autoFocus
          value={term}
          onValueChange={next => {
            setTerm(next);
            setActive(0);
          }}
          onKeyDown={event => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActive(Math.min(current + 1, rows.length - 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive(Math.max(current - 1, 0));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              choose(rows[current]);
            }
          }}
        />
        <div className={styles.results}>{body}</div>
      </div>
    </Popover>
  );
};
