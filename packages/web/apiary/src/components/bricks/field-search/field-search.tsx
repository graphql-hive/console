import { useId, useMemo, useRef, useState } from 'react';
import { Button, MenuSectionHead, Popover, SearchField } from '@graphql-hive/honeycomb-primitives';
import { useActiveDescendant } from '@graphql-hive/honeycomb-primitives/hooks/use-active-descendant';
import { isApplePlatform } from '../../../keyboard/platform';
import { useShortcut } from '../../../keyboard/use-shortcut';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick } from '../../../state';
import { useApiaryStore } from '../../../state/apiary-store-context';
import { INSTANCE_ATTR } from '../../../state/instance-id';
import { scope } from '../../../theme/scope';
import {
  composeSearch,
  type AddableMatch,
  type ElsewhereMatch,
  type PickedMatch,
} from '../editor/codemirror/compose-search';
import { PickerRow } from '../picker-row/picker-row';
import type { FieldSearchLabels } from './field-search.labels';
import { fieldSearchStyles as styles } from './field-search.css';

type Row =
  | { kind: 'picked'; match: PickedMatch }
  | { kind: 'addable'; match: AddableMatch }
  | { kind: 'elsewhere'; match: ElsewhereMatch };

const NONE = { picked: [], addable: [], elsewhere: [] };

export type FieldSearchProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<FieldSearchLabels>;
};

/**
 * Finds a field for the operation the caret is in, from a button in the Inline fields view's control
 * row: the fields it already picks, to jump to, the fields that can be added where it stands, and
 * the fields anywhere else in the schema, which are added with the path that reaches them.
 */
export const FieldSearch = ({ labels: own }: FieldSearchProps = {}) => {
  const labels = useLabels('fieldSearch', own);
  const { schema, revealAt, toggleField } = useAppPick('schema', 'revealAt', 'toggleField');
  const store = useApiaryStore();

  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const listId = useId();
  const here = useRef<HTMLSpanElement>(null);
  // Where focus goes when the popover closes, when that is not its button.
  const returnTo = useRef<HTMLElement | null>(null);

  useShortcut('document.find-field', () => {
    returnTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  });

  const found = useMemo(() => {
    if (!schema || !open) return NONE;
    // Read while open, not subscribed to: the document cannot change under the open popover,
    // and a closed one has no reason to render for every key typed.
    const { query, cursor } = store.getState();
    return composeSearch({ query, schema, cursor, term });
  }, [schema, open, term, store]);
  const rows: Row[] = [
    ...found.picked.map(match => ({ kind: 'picked' as const, match })),
    ...found.addable.map(match => ({ kind: 'addable' as const, match })),
    ...found.elsewhere.map(match => ({ kind: 'elsewhere' as const, match })),
  ];
  const {
    active: current,
    setActive,
    optionId,
    activeId,
    onMoveKey,
  } = useActiveDescendant({ count: rows.length });

  const close = () => {
    setOpen(false);
    setTerm('');
    setActive(0);
  };

  const choose = (row: Row | undefined) => {
    if (!row) return;
    // The field is found or added in the editor, so that is where to carry on.
    returnTo.current =
      here.current?.closest(`[${INSTANCE_ATTR}]`)?.querySelector<HTMLElement>('.cm-content') ??
      null;
    if (row.kind === 'picked') revealAt(row.match.pos);
    else toggleField(row.match.target);
    close();
  };

  const rowAt = (row: Row, index: number) => (
    <PickerRow
      key={`${row.kind} ${row.match.coordinate} ${index}`}
      name={row.match.name}
      detail={
        <>
          {row.match.coordinate}&nbsp;&nbsp;{row.match.typeLabel}
        </>
      }
      end={
        row.kind === 'picked'
          ? labels.picked(row.match.line)
          : row.kind === 'addable'
            ? labels.add
            : labels.goTo
      }
      active={index === current}
      optionId={optionId(index)}
      onMouseEnter={() => setActive(index)}
      onClick={() => choose(row)}
    />
  );

  let body;
  if (term.trim() === '') {
    body = <div className={styles.message}>{labels.prompt}</div>;
  } else if (rows.length === 0) {
    body = <div className={styles.message}>{labels.noMatch}</div>;
  } else {
    const section = (heading: string, kind: Row['kind'], from: number) =>
      found[kind].length > 0 ? (
        <div role="group" aria-label={heading} className={styles.list}>
          <MenuSectionHead>{heading}</MenuSectionHead>
          {found[kind].map((match, index) => rowAt({ kind, match } as Row, from + index))}
        </div>
      ) : null;
    body = (
      <>
        <div id={listId} role="listbox" aria-label={labels.find} className={styles.list}>
          {section(labels.pickedHeading, 'picked', 0)}
          {section(labels.addableHeading, 'addable', found.picked.length)}
          {section(
            labels.elsewhereHeading,
            'elsewhere',
            found.picked.length + found.addable.length,
          )}
        </div>
        <div className={styles.foot}>{labels.hint}</div>
      </>
    );
  }

  return (
    <>
      <span ref={here} hidden />
      <Popover
        label={labels.find}
        open={open}
        onOpenChange={next => (next ? setOpen(true) : close())}
        finalFocus={() => {
          const target = returnTo.current;
          returnTo.current = null;
          return target?.isConnected ? target : true;
        }}
        trigger={
          <Button
            iconOnly
            variant="secondary"
            size="sm"
            icon="magnifying-glass"
            label={labels.find}
            aria-keyshortcuts={isApplePlatform() ? 'Meta+Shift+F' : 'Control+Shift+F'}
          />
        }
      >
        <div {...scope} className={styles.panel}>
          <SearchField
            variant="inset"
            label={labels.find}
            clearLabel={labels.clear}
            placeholder={labels.find}
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls={rows.length > 0 ? listId : undefined}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            value={term}
            onValueChange={next => {
              setTerm(next);
              setActive(0);
            }}
            onKeyDown={event => {
              if (!onMoveKey(event) && event.key === 'Enter') {
                event.preventDefault();
                choose(rows[current]);
              }
            }}
          />
          <div className={styles.results}>{body}</div>
        </div>
      </Popover>
    </>
  );
};
