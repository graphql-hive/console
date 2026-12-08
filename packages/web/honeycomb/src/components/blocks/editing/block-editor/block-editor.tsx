import { useId, useState, type ReactElement, type ReactNode } from 'react';
import {
  FilterPanel,
  type FilterPanelSingleProps,
} from '../../../filters/filter-panel/filter-panel';
import {
  SavedFilterList,
  type SavedFilterListProps,
} from '../../../filters/saved-filter-list/saved-filter-list';
import { RowContent } from '../../../floating/menu/menu';
import { Popover } from '../../../floating/popover/popover';
import { Field } from '../../../forms/field/field';
import { Icon, type IconName } from '../../../foundations/icon/icon';
import { DropdownButton } from '../../../navigation/dropdown-button/dropdown-button';
import { Button } from '../../../primitives/button/button';
import { Input } from '../../../primitives/input/input';
import { ActionLink, type LinkAction } from '../../../primitives/link/link';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../../../primitives/segmented-control/segmented-control';
import { Toggle } from '../../../primitives/toggle/toggle';
import { menuStyles } from '../../../floating/menu/menu.css';
import { fieldStyles } from '../../../forms/field/field.css';
import { blockEditorStyles as styles } from './block-editor.css';

/** One text field of the block, such as its title. */
export type BlockEditorField = {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  /** What is wrong with it, such as a title left empty. */
  error?: ReactNode;
  /** Shown but not changed here. */
  readOnly?: boolean;
};

/** A few choices on one line, such as the range presets. */
export type BlockEditorChoice = {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SegmentedControlOption[];
};

/** The target the block reads, picked from a list that can be searched. */
export type BlockEditorTarget = {
  /** "Target". */
  label: string;
  /** The picked target as the button shows it: "acme / production". */
  text: ReactNode;
  /** The targets to pick from. Picking one closes the list. */
  picker: Omit<FilterPanelSingleProps, 'kind'>;
};

/** The saved filter the block follows. */
export type BlockEditorSavedFilter = {
  icon?: IconName;
  /** The saved filter's name. */
  title: string;
  /** Where it is saved and what it holds: "Saved filter on acme / production · 3 operations". */
  subtitle?: ReactNode;
  /** The saved filters to pick another from. Picking one closes the list. Without it the row only shows. */
  picker?: SavedFilterListProps;
};

export type BlockEditorProps = {
  /** "Edit block". */
  title: ReactNode;
  /** "Changes apply to this block only." */
  subtitle?: ReactNode;
  fields: readonly BlockEditorField[];
  target?: BlockEditorTarget;
  /** The time the block covers. */
  range?: BlockEditorChoice;
  /** A block follows a saved filter or has no filter: a switch, with the saved filter under it. */
  filter?: {
    /** "Saved filter". */
    label: string;
    /** Whether the block follows a saved filter. */
    on: boolean;
    onChange: (on: boolean) => void;
    /** The saved filter in use. Pass it while the switch is on. */
    saved?: BlockEditorSavedFilter;
    /** One quiet line under it: "Edits to the saved filter in Insights show up here too." */
    hint?: ReactNode;
  };
  /** A link at the start of the buttons' row, such as Open in Insights. */
  link?: LinkAction;
  labels: {
    /** The button that closes the panel: "Cancel". */
    cancel: string;
    /** The button that keeps the changes: "Save". */
    submit: string;
  };
  /** Stops saving, while a field is wrong or a save is on its way. */
  disabled?: boolean;
  onCancel: () => void;
  /** Called by the save button and by Enter in a field. */
  onSubmit: () => void;
};

function EditorField({
  label,
  value,
  onValueChange,
  placeholder,
  error,
  readOnly,
}: BlockEditorField): ReactElement {
  return (
    <Field label={label} error={error}>
      <Input
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        readOnly={readOnly}
      />
    </Field>
  );
}

type EditorChoiceProps = BlockEditorChoice & { children?: ReactNode };

/** A label over a segmented control. Shared with the BlockPicker; not exported from the package. */
export function EditorChoice({
  label,
  value,
  onValueChange,
  options,
  children,
}: EditorChoiceProps): ReactElement {
  return (
    <div className={styles.choice}>
      <span className={styles.label}>{label}</span>
      <SegmentedControl
        size="sm"
        aria-label={label}
        value={value}
        onValueChange={onValueChange}
        options={options}
      />
      {children}
    </div>
  );
}

/** The target as a button that opens its list. Shared with the BlockPicker; not exported from the package. */
export function EditorTarget({
  label,
  text,
  picker,
  variant = 'inset',
}: BlockEditorTarget & { variant?: 'raised' | 'inset' }): ReactElement {
  const labelId = useId();
  const textId = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className={fieldStyles.field}>
      <span id={labelId} className={fieldStyles.label}>
        {label}
      </span>
      <Popover
        kind="panel"
        label={picker.label}
        open={open}
        onOpenChange={setOpen}
        trigger={
          <DropdownButton variant={variant} aria-labelledby={`${labelId} ${textId}`}>
            <span id={textId}>{text}</span>
          </DropdownButton>
        }
      >
        <FilterPanel
          kind="single"
          {...picker}
          onValueChange={value => {
            picker.onValueChange(value);
            setOpen(false);
          }}
        />
      </Popover>
    </div>
  );
}

function EditorSavedFilter({
  icon,
  title,
  subtitle,
  picker,
}: BlockEditorSavedFilter): ReactElement {
  const [open, setOpen] = useState(false);
  const content = (
    <RowContent
      icon={icon ?? 'funnel-simple'}
      subtitle={subtitle}
      end={
        picker ? (
          <span className={menuStyles.trailing}>
            <Icon name="caret-up-down" />
          </span>
        ) : undefined
      }
    >
      {title}
    </RowContent>
  );
  if (!picker) {
    return <div className={styles.saved}>{content}</div>;
  }
  return (
    <Popover
      label={picker.label}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button type="button" className={styles.savedButton}>
          {content}
        </button>
      }
    >
      <SavedFilterList
        {...picker}
        items={picker.items.map(item => ({
          ...item,
          onSelect: () => {
            item.onSelect?.();
            setOpen(false);
          },
        }))}
      />
    </Popover>
  );
}

/**
 * Edits one block of a dashboard: its title, its target, its range and its filter. It goes in a
 * Popover of `kind="panel"`, opened from Edit filter and range in the block's menu.
 */
export function BlockEditor({
  title,
  subtitle,
  fields,
  target,
  range,
  filter,
  link,
  labels,
  disabled,
  onCancel,
  onSubmit,
}: BlockEditorProps): ReactElement {
  const titleId = useId();
  const filterId = useId();

  return (
    <form
      className={styles.panel}
      aria-labelledby={titleId}
      onSubmit={event => {
        event.preventDefault();
        if (!disabled) {
          onSubmit();
        }
      }}
    >
      <div className={styles.top}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>
      <div className={menuStyles.divider} />
      <div className={styles.body}>
        {fields.map(field => (
          <EditorField key={field.id} {...field} />
        ))}
        {target ? <EditorTarget {...target} /> : null}
        {range ? <EditorChoice {...range} /> : null}
        {filter ? (
          <div className={styles.choice}>
            <div className={styles.switch}>
              <span id={filterId} className={styles.label}>
                {filter.label}
              </span>
              <Toggle
                aria-labelledby={filterId}
                checked={filter.on}
                onCheckedChange={filter.onChange}
              />
            </div>
            {filter.saved ? <EditorSavedFilter {...filter.saved} /> : null}
            {filter.hint ? <p className={styles.hint}>{filter.hint}</p> : null}
          </div>
        ) : null}
      </div>
      <div className={menuStyles.divider} />
      <div className={styles.actions}>
        {link ? <ActionLink action={link} kind="internal" /> : null}
        <span className={styles.spacer} />
        <Button size="sm" variant="secondary" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button size="sm" type="submit" variant="primary" disabled={disabled}>
          {labels.submit}
        </Button>
      </div>
    </form>
  );
}
