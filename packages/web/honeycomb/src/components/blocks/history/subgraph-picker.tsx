import type { ReactElement, ReactNode } from 'react';
import {
  Icon,
  Link,
  MenuDivider,
  rowAttributes,
  RowContent,
  SearchField,
  Stack,
} from '@graphql-hive/honeycomb-primitives';
import { inert } from '@graphql-hive/honeycomb-primitives/inert';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { Block, type BlockProps } from '../block/block';
import { historyStyles as styles } from './history.css';

export type SubgraphPickerEntry = {
  id: string;
  name: string;
  /** What the version did to it, at the row's end: "Updated", "Removed". */
  tag?: ReactNode;
};

export type SubgraphPickerProps = Pick<
  BlockProps,
  'variant' | 'onVariantChange' | 'styleLabels'
> & {
  /** How many subgraphs the version has. */
  count?: ReactNode;
  /** The subgraphs this version changed, always listed. */
  subgraphs: readonly SubgraphPickerEntry[];
  /** The rest, behind a row that folds them open in place. */
  unchanged?: {
    /** "13 unchanged". */
    label: string;
    subgraphs: readonly SubgraphPickerEntry[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
  };
  /** The `id` of the subgraph being read. */
  value: string;
  onValueChange: (id: string) => void;
  /** A link under the list, where subgraphs can be added: "New subgraph". */
  add?: { label: string; onClick: () => void };
  /** Under the list and its link, such as the fields of a subgraph being added. */
  children?: ReactNode;
  /** The host does the searching and passes the subgraphs that match. */
  search: { value: string; onValueChange: (value: string) => void };
  labels: {
    /** The block's name: "Subgraphs". */
    title: string;
    /** Names the search field, and stands in it while it is empty: "Find a subgraph". */
    search: string;
    clear: string;
    /** In place of the rows when the search matches none. */
    empty: ReactNode;
  };
};

function PickerRow({
  entry,
  current,
  onPick,
}: {
  entry: SubgraphPickerEntry;
  current: boolean;
  onPick: () => void;
}): ReactElement {
  const row = rowAttributes({});
  return (
    <li>
      <button
        type="button"
        {...row}
        className={`${row.className} ${styles.pickerRow}`}
        aria-current={current ? 'true' : undefined}
        onClick={onPick}
      >
        <RowContent type={entry.tag}>
          <span className={styles.pickerName}>{entry.name}</span>
        </RowContent>
      </button>
    </li>
  );
}

/** How tall the unchanged subgraphs get before they scroll: eight rows. */
const unchangedHeight = 270;

/**
 * Figma's Subgraphs tray beside a version's subgraph diff: picks the subgraph whose schema shows.
 * The ones the version changed come first; the rest fold open under a row that counts them.
 */
export function SubgraphPicker({
  count,
  subgraphs,
  unchanged,
  value,
  onValueChange,
  search,
  add,
  children,
  labels,
  variant = 'tray',
  ...style
}: SubgraphPickerProps): ReactElement {
  const none = subgraphs.length === 0 && (unchanged?.subgraphs.length ?? 0) === 0;
  const unchangedRow = rowAttributes({});
  return (
    <Block {...style} variant={variant} label={labels.title} count={count}>
      <Stack gap={0.5}>
        <div className={styles.pickerSearch}>
          <SearchField
            variant="inset"
            label={labels.search}
            placeholder={labels.search}
            clearLabel={labels.clear}
            value={search.value}
            onValueChange={search.onValueChange}
          />
        </div>
        {none ? <p className={styles.pickerEmpty}>{labels.empty}</p> : null}
        {subgraphs.length > 0 ? (
          <Stack gap={0.5} render={<ul />}>
            {subgraphs.map(entry => (
              <PickerRow
                key={entry.id}
                entry={entry}
                current={entry.id === value}
                onPick={() => onValueChange(entry.id)}
              />
            ))}
          </Stack>
        ) : null}
        {unchanged && unchanged.subgraphs.length > 0 ? (
          <>
            {subgraphs.length > 0 ? <MenuDivider /> : null}
            <button
              type="button"
              {...unchangedRow}
              className={`${unchangedRow.className} ${styles.pickerRow}`}
              aria-expanded={unchanged.open}
              onClick={() => unchanged.onOpenChange(!unchanged.open)}
            >
              <RowContent
                end={
                  <span className={styles.pickerCaret}>
                    <Icon name="caret-right" />
                  </span>
                }
              >
                {unchanged.label}
              </RowContent>
            </button>
            <div
              className={styles.fold}
              {...(unchanged.open ? {} : { 'data-folded': '' })}
              {...inert(!unchanged.open)}
            >
              <div className={styles.foldInner}>
                <Scroller maxHeight={unchangedHeight} focusable={false}>
                  <Stack gap={0.5} render={<ul />}>
                    {unchanged.subgraphs.map(entry => (
                      <PickerRow
                        key={entry.id}
                        entry={entry}
                        current={entry.id === value}
                        onPick={() => onValueChange(entry.id)}
                      />
                    ))}
                  </Stack>
                </Scroller>
              </div>
            </div>
          </>
        ) : null}
        {add ? (
          <div>
            <Link kind="add" onClick={add.onClick}>
              {add.label}
            </Link>
          </div>
        ) : null}
        {children}
      </Stack>
    </Block>
  );
}
