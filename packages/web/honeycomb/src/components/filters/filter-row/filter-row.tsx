import { useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import { Popover } from '../../floating/popover/popover';
import { Tooltip } from '../../floating/tooltip/tooltip';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Button, type ButtonAction } from '../../primitives/button/button';
import { Count } from '../../primitives/count/count';
import { filterRowStyles } from './filter-row.css';

export type FilterRowLabels = {
  /** Names the row for assistive technology: "Filters". */
  row: string;
  /** The button that starts the row: "Filter". */
  filter: string;
  /** Names a chip's clear button: `name => "Remove the Client filter"`. */
  remove: (name: string) => string;
};

/** What a chip or the Filter button opens, and its open state when the host keeps it. */
export type FilterPopover = {
  content: ReactNode;
  /** `menu` has an edge and padding, for a FilterMenu; `panel` has neither, for a FilterPanel. */
  kind?: 'menu' | 'panel';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export type FilterChipProps = {
  /** Must be unique in the row. */
  id: string;
  /** What is filtered: "Client". Shown before the value, or in a tooltip when the chip has an `icon`. */
  name: string;
  /** Stands in for the name. Figma gives one to Operation, Client, Field, Subgraph, Schema and the date range. */
  icon?: IconName;
  /** "is" or "is not", for a filter that can exclude. */
  operator?: ReactNode;
  /** What it is narrowed to: one value, or a count such as "3 operations". */
  value: ReactNode;
  /** Clears the filter. Leave it out for one that is always there, such as the date range. */
  onRemove?: () => void;
  /** Makes the value a button that opens this, for a filter with several values, a range or a date. */
  panel?: FilterPopover;
};

export type FilterRowProps = {
  labels: FilterRowLabels;
  /** One chip per filter in use, after the Filter button, in this order. */
  filters: readonly FilterChipProps[];
  /** What the Filter button opens. */
  menu?: FilterPopover;
  /** How many filters are in use, beside the Filter button's label. */
  count?: ReactNode;
  /** The saved filter that is on. Its name takes the Filter button's place and still opens `menu`. */
  saved?: { name: ReactNode; onRemove: () => void };
  /** A button after the chips, such as Save filter. */
  action?: FilterRowAction;
};

/** With a `panel`, the button opens it, as Save filter opens a SaveFilterPanel. */
export type FilterRowAction = Omit<ButtonAction, 'onClick'> & {
  onClick?: () => void;
  panel?: Omit<FilterPopover, 'kind'>;
};

function Separator(): ReactElement {
  return <span className={filterRowStyles.separator} aria-hidden />;
}

type OpensProps = {
  label: string;
  panel?: FilterPopover;
  trigger: ReactElement;
  /** The chip the trigger sits in. The panel lines up with its edge. */
  anchor?: RefObject<Element | null>;
};

function Opens({ label, panel, trigger, anchor }: OpensProps): ReactElement {
  return panel ? (
    <Popover
      kind={panel.kind ?? 'panel'}
      label={label}
      trigger={trigger}
      anchor={anchor}
      open={panel.open}
      onOpenChange={panel.onOpenChange}
    >
      {panel.content}
    </Popover>
  ) : (
    trigger
  );
}

type ClearProps = { label: string; onClick: () => void };

function Clear({ label, onClick }: ClearProps): ReactElement {
  return (
    <>
      <Separator />
      <button type="button" className={filterRowStyles.clear} aria-label={label} onClick={onClick}>
        <Icon name="x" size={14} />
      </button>
    </>
  );
}

type ChipProps = {
  chip: Omit<FilterChipProps, 'id'>;
  /** Needed for a chip that can be removed. */
  labels?: Pick<FilterRowLabels, 'remove'>;
};

/** One chip of the row. Also used alone, as the range of a PlanUsage block. */
export function FilterChip({ chip, labels }: ChipProps): ReactElement {
  const { name, icon, operator, value, onRemove, panel } = chip;
  const text = <span className={filterRowStyles.text}>{value}</span>;
  const root = useRef<HTMLDivElement>(null);

  return (
    <div ref={root} className={filterRowStyles.chip} role="group" aria-label={name}>
      {icon ? (
        <Tooltip content={name}>
          <span className={filterRowStyles.key}>
            <Icon name={icon} size={14} />
          </span>
        </Tooltip>
      ) : (
        <span className={filterRowStyles.key}>{name}</span>
      )}
      <Separator />
      {operator ? (
        <>
          <span className={filterRowStyles.key}>{operator}</span>
          <Separator />
        </>
      ) : null}
      {panel ? (
        <Opens
          label={name}
          panel={panel}
          anchor={root}
          trigger={
            <button type="button" className={filterRowStyles.valueButton}>
              {text}
              <span className={filterRowStyles.caret}>
                <Icon name="caret-down" size={12} />
              </span>
            </button>
          }
        />
      ) : (
        <span className={filterRowStyles.value}>{text}</span>
      )}
      {onRemove && labels ? <Clear label={labels.remove(name)} onClick={onRemove} /> : null}
    </div>
  );
}

function Action({ action }: { action: FilterRowAction }): ReactElement {
  const { label, panel, variant = 'secondary', ...rest } = action;
  return (
    <Opens
      label={String(label)}
      panel={panel}
      trigger={
        <Button variant={variant} size="sm" {...rest}>
          {label}
        </Button>
      }
    />
  );
}

/**
 * The filters of a page: the Filter button, then a chip for each filter in use. It goes in the
 * `leading` of a Controls row. A filter shows a chip only while it narrows the results.
 */
export function FilterRow({
  labels,
  filters,
  menu,
  count,
  saved,
  action,
}: FilterRowProps): ReactElement {
  const savedChip = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const focusWithin = useRef(false);
  const isSaved = saved !== undefined;
  const hasAction = action !== undefined;
  const chips = filters.length;
  const before = useRef({ isSaved, hasAction, chips });

  // Saving, picking a saved filter or removing a chip takes away the button that had the focus.
  // Keep it in the row.
  useEffect(() => {
    const was = before.current;
    const gone = was.isSaved !== isSaved || (was.hasAction && !hasAction) || chips < was.chips;
    before.current = { isSaved, hasAction, chips };
    if (gone && focusWithin.current && document.activeElement === document.body) {
      row.current?.querySelector('button')?.focus();
    }
  }, [isSaved, hasAction, chips]);

  return (
    <div
      ref={row}
      className={filterRowStyles.row}
      role="group"
      aria-label={labels.row}
      onFocus={() => {
        focusWithin.current = true;
      }}
      onBlur={event => {
        if (event.relatedTarget) {
          focusWithin.current = false;
        }
      }}
    >
      {saved ? (
        <div ref={savedChip} className={filterRowStyles.chip}>
          <Opens
            label={labels.filter}
            panel={menu}
            anchor={savedChip}
            trigger={
              <button type="button" className={filterRowStyles.valueButton}>
                <span className={filterRowStyles.text}>{saved.name}</span>
              </button>
            }
          />
          <Clear label={labels.remove(String(saved.name))} onClick={saved.onRemove} />
        </div>
      ) : (
        <Opens
          label={labels.filter}
          panel={menu}
          trigger={
            <button type="button" className={filterRowStyles.button}>
              <Icon name="funnel-simple" size={14} />
              {labels.filter}
              {count === undefined ? null : <Count tone="accent">{count}</Count>}
            </button>
          }
        />
      )}
      {filters.map(chip => (
        <FilterChip key={chip.id} chip={chip} labels={labels} />
      ))}
      {action ? <Action action={action} /> : null}
    </div>
  );
}
