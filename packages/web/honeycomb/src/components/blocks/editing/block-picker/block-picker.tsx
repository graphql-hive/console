import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { MenuSectionHead, RowContent } from '../../../floating/menu/menu';
import { MenuEmptyState, MenuFooter } from '../../../floating/menu/menu-panel';
import type { IconName } from '../../../foundations/icon/icon';
import { Scroller } from '../../../layouts/scroll-area/scroll-area';
import { Button } from '../../../primitives/button/button';
import { SearchField } from '../../../primitives/search-field/search-field';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../../../primitives/segmented-control/segmented-control';
import {
  EditorChoice,
  EditorTarget,
  type BlockEditorChoice,
  type BlockEditorTarget,
} from '../block-editor/block-editor';
import { menuStyles } from '../../../floating/menu/menu.css';
import { blockPickerStyles as styles } from './block-picker.css';

/** One block that can go on the dashboard. */
export type BlockPickerItem = {
  id: string;
  icon: IconName;
  title: string;
  /** What it shows and the sizes it allows, or why it can't be chosen. */
  subtitle?: ReactNode;
  disabled?: boolean;
};

/** The blocks of one scope, under a heading such as "Organization". */
export type BlockPickerGroup = { id: string; label: string; items: readonly BlockPickerItem[] };

export type BlockPickerProps = {
  /** "Add block", or "Swap Exports for…". */
  title: ReactNode;
  /** Narrows the list to one scope: All, Organization, Project and so on. */
  scope?: {
    /** Names the control for assistive technology: "Scope". */
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    options: readonly SegmentedControlOption[];
  };
  /** The search over the list. The host does the searching and passes the matching `groups`. */
  search: {
    /** Names the field for assistive technology. */
    label: string;
    placeholder?: string;
    clearLabel: string;
    value: string;
    onValueChange: (value: string) => void;
  };
  groups: readonly BlockPickerGroup[];
  /** The id of the block the right side shows. */
  value?: string;
  onValueChange: (id: string) => void;
  /** Shown in place of the list when no block matches. */
  empty: { title: string; body?: ReactNode };
  /** What the chosen block needs before it is added. Leave all three out and `nothingToSet` shows. */
  target?: BlockEditorTarget;
  range?: BlockEditorChoice;
  size?: BlockEditorChoice;
  /** "Nothing to set". */
  nothingToSet?: ReactNode;
  /** Over the preview: "Preview · M". */
  previewLabel?: ReactNode;
  /** The chosen block as it will look, at the width it will have. */
  preview?: ReactNode;
  /** Beside the buttons: where the block will go. */
  note?: ReactNode;
  labels: {
    /** Names the list for assistive technology: "Blocks". */
    list: string;
    /** The button that closes the panel: "Cancel". */
    cancel: string;
    /** The button that takes the chosen block: "Add block" or "Swap block". */
    confirm: string;
  };
  /** The footer's key hints: "move", "add" and "close". */
  hints: { move: string; confirm: string; close: string };
  /** Stops confirming, while nothing is chosen. */
  disabled?: boolean;
  onCancel: () => void;
  /** Called by the confirm button and by Enter in the search. */
  onConfirm: () => void;
};

type PickerRowProps = BlockPickerItem & {
  optionId: string;
  selected: boolean;
  onSelect: () => void;
};

function PickerRow({
  optionId,
  icon,
  title,
  subtitle,
  disabled,
  selected,
  onSelect,
}: PickerRowProps): ReactElement {
  return (
    <div
      id={optionId}
      role="option"
      tabIndex={-1}
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      className={`${menuStyles.row} ${styles.row}`}
      {...(disabled ? { 'data-disabled': '' } : {})}
      // The search keeps the focus, so the arrow keys go on working after a click.
      onMouseDown={event => event.preventDefault()}
      onClick={disabled ? undefined : onSelect}
    >
      <RowContent icon={icon} subtitle={subtitle}>
        {title}
      </RowContent>
    </div>
  );
}

const moveKeys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

/**
 * Chooses a block for the dashboard: the list of blocks on the left, and what the highlighted one
 * needs, with a preview, on the right. It goes in a Popover of `kind="panel"`, opened from Add
 * block or from Swap block in a block's menu.
 */
export function BlockPicker({
  title,
  scope,
  search,
  groups,
  value,
  onValueChange,
  empty,
  target,
  range,
  size,
  nothingToSet,
  previewLabel,
  preview,
  note,
  labels,
  hints,
  disabled,
  onCancel,
  onConfirm,
}: BlockPickerProps): ReactElement {
  const id = useId();
  const titleId = `${id}-title`;
  const listId = `${id}-list`;
  const optionId = (item: string) => `${id}-option-${item}`;
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  /** Set as the panel opens and by the arrow keys, so a click or a hover never scrolls the list. */
  const follow = useRef(true);

  const enabled = groups.flatMap(group => group.items).filter(item => !item.disabled);
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);

  // The panel opens ready for typing and for the arrow keys.
  useEffect(() => {
    field.current?.focus();
  }, []);

  useEffect(() => {
    if (follow.current && value !== undefined) {
      follow.current = false;
      list.current
        ?.querySelector(`#${CSS.escape(optionId(value))}`)
        ?.scrollIntoView({ block: 'nearest' });
    }
  });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!moveKeys.includes(event.key) || enabled.length === 0) {
      return;
    }
    // Home and End belong to the text while there is some.
    if ((event.key === 'Home' || event.key === 'End') && search.value !== '') {
      return;
    }
    event.preventDefault();
    const at = enabled.findIndex(item => item.id === value);
    const moves: Record<string, number> = {
      ArrowDown: at === -1 ? 0 : Math.min(at + 1, enabled.length - 1),
      ArrowUp: at === -1 ? enabled.length - 1 : Math.max(at - 1, 0),
      Home: 0,
      End: enabled.length - 1,
    };
    const next = enabled[moves[event.key]!]!;
    follow.current = true;
    onValueChange(next.id);
  };

  const hasSettings = target || range || size;

  return (
    <form
      className={styles.panel}
      aria-labelledby={titleId}
      onSubmit={event => {
        event.preventDefault();
        if (!disabled) {
          onConfirm();
        }
      }}
    >
      <div className={styles.top}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {scope ? (
          <SegmentedControl
            size="sm"
            aria-label={scope.label}
            value={scope.value}
            onValueChange={scope.onValueChange}
            options={scope.options}
          />
        ) : null}
      </div>
      <SearchField
        variant="bar"
        ref={field}
        role="combobox"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={value === undefined ? undefined : optionId(value)}
        label={search.label}
        placeholder={search.placeholder}
        clearLabel={search.clearLabel}
        value={search.value}
        onValueChange={search.onValueChange}
        onKeyDown={onKeyDown}
      />
      <div className={styles.body}>
        <Scroller className={styles.listScroll} focusable={false}>
          <div
            ref={list}
            id={listId}
            role="listbox"
            aria-label={labels.list}
            className={styles.list}
          >
            {total === 0 ? (
              <MenuEmptyState icon="magnifying-glass" title={empty.title}>
                {empty.body}
              </MenuEmptyState>
            ) : (
              groups.map(group =>
                group.items.length === 0 ? null : (
                  <div
                    key={group.id}
                    role="group"
                    aria-label={group.label}
                    className={styles.group}
                  >
                    <MenuSectionHead>{group.label}</MenuSectionHead>
                    {group.items.map(item => (
                      <PickerRow
                        key={item.id}
                        {...item}
                        optionId={optionId(item.id)}
                        selected={item.id === value}
                        onSelect={() => onValueChange(item.id)}
                      />
                    ))}
                  </div>
                ),
              )
            )}
          </div>
        </Scroller>
        <div className={styles.side}>
          {hasSettings ? (
            <div className={styles.settings}>
              {target ? (
                <div className={styles.target}>
                  <EditorTarget {...target} variant="raised" />
                </div>
              ) : null}
              {range ? <EditorChoice {...range} /> : null}
              {size ? <EditorChoice {...size} /> : null}
            </div>
          ) : nothingToSet ? (
            <p className={styles.note}>{nothingToSet}</p>
          ) : null}
          {previewLabel ? <span className={styles.previewLabel}>{previewLabel}</span> : null}
          <div className={styles.preview}>{preview}</div>
          <div className={styles.actions}>
            <span className={styles.placement} aria-live="polite">
              {note}
            </span>
            <Button size="sm" variant="secondary" onClick={onCancel}>
              {labels.cancel}
            </Button>
            <Button size="sm" type="submit" variant="primary" disabled={disabled}>
              {labels.confirm}
            </Button>
          </div>
        </div>
      </div>
      <MenuFooter
        hints={[
          { keys: ['↑', '↓'], label: hints.move },
          { keys: ['↵'], label: hints.confirm },
          { keys: ['esc'], label: hints.close },
        ]}
      />
    </form>
  );
}
