import { forwardRef, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Popover } from '../../floating/popover/popover';
import { Tooltip } from '../../floating/tooltip/tooltip';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { filterChipStyles } from './filter-chip.css';

/** What a chip or the Filter button opens, and its open state when the host keeps it. */
export type FilterPopover = {
  content: ReactNode;
  /** `menu` has an edge and padding, for a FilterMenu; `panel` has neither, for a FilterPanel. */
  kind?: 'menu' | 'panel';
  /** `top` is for a chip at the foot of what it belongs to. */
  side?: 'top' | 'bottom';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export type FilterChipProps = {
  /** Must be unique in the row. */
  id: string;
  /** What is filtered: "Client". Shown before the value, or in a tooltip when the chip has an `icon`. */
  name: string;
  /** Stands in for the name, on Operation, Client, Field, Subgraph, Schema and the date range. */
  icon?: IconName;
  /** "is" or "is not", for a filter that can exclude. */
  operator?: ReactNode;
  /** What it is narrowed to: one value, or a count such as "3 operations". */
  value: ReactNode;
  /**
   * A dot before the value, for something that needs a look inside what the chip opens. The text
   * says what, for assistive technology: "Unsaved documents".
   */
  dot?: string;
  /** Clears the filter. Leave it out for one that is always there, such as the date range. */
  onRemove?: () => void;
  /** Makes the value a button that opens this, for a filter with several values, a range or a date. */
  panel?: FilterPopover;
  /** Shown in a tooltip over the chip while its panel is closed: a glance at what the panel holds. */
  preview?: ReactNode;
};

type ChipProps = {
  chip: Omit<FilterChipProps, 'id'>;
  /** Needed for a chip that can be removed: `name => "Remove the Client filter"`. */
  labels?: { remove: (name: string) => string };
  /**
   * `raised` is a chip in a FilterRow. `inset` is for a chip among other controls, such as the
   * Variables and Headers chips over an operation. `flat` has no fill of its own, for chips that
   * share one box.
   */
  surface?: 'raised' | 'inset' | 'flat';
};

/** The hairline between the parts of a FilterChip, for a control that sits in a chip's row. */
export function FilterChipSeparator(): ReactElement {
  return <span className={filterChipStyles.separator} aria-hidden />;
}

/**
 * A name and its value in one chip. With a `panel` the value is a button that opens it. It is a
 * FilterRow's chip, and is also used alone. Its ref is the button that opens the panel, or the
 * remove button on a chip without one.
 */
export const FilterChip = forwardRef<HTMLButtonElement, ChipProps>(function FilterChip(
  { chip, labels, surface = 'raised' },
  ref,
) {
  const { name, icon, operator, value, dot, onRemove, panel, preview } = chip;
  const [opened, setOpened] = useState(false);
  const open = panel?.open ?? opened;
  const text = (
    <>
      {dot ? <span className={filterChipStyles.dot} role="img" aria-label={dot} /> : null}
      <span className={filterChipStyles.text}>{value}</span>
    </>
  );
  const root = useRef<HTMLDivElement>(null);
  // A flat chip is one button, so its name's tooltip is the chip's.
  const named = surface === 'flat' && icon !== undefined && preview === undefined;

  const body = (
    <div
      ref={root}
      className={
        surface === 'raised'
          ? filterChipStyles.chip
          : `${filterChipStyles.chip} ${filterChipStyles[surface]}`
      }
      role="group"
      aria-label={name}
    >
      {icon ? (
        <Tooltip content={name} disabled={preview !== undefined || named}>
          <span className={filterChipStyles.key}>
            <Icon name={icon} size={14} />
          </span>
        </Tooltip>
      ) : (
        <span className={filterChipStyles.key}>{name}</span>
      )}
      <FilterChipSeparator />
      {operator ? (
        <>
          <span className={filterChipStyles.key}>{operator}</span>
          <FilterChipSeparator />
        </>
      ) : null}
      {panel ? (
        <Popover
          kind={panel.kind ?? 'panel'}
          side={panel.side}
          label={name}
          anchor={root}
          open={panel.open}
          onOpenChange={next => {
            setOpened(next);
            panel.onOpenChange?.(next);
          }}
          trigger={
            <button ref={ref} type="button" className={filterChipStyles.valueButton}>
              {text}
              <span className={filterChipStyles.caret}>
                <Icon name="caret-down" size={12} />
              </span>
            </button>
          }
        >
          {panel.content}
        </Popover>
      ) : (
        <span className={filterChipStyles.value}>{text}</span>
      )}
      {onRemove && labels ? (
        <>
          <FilterChipSeparator />
          <button
            ref={panel ? undefined : ref}
            type="button"
            className={filterChipStyles.clear}
            aria-label={labels.remove(name)}
            onClick={onRemove}
          >
            <Icon name="x" size={14} />
          </button>
        </>
      ) : null}
    </div>
  );

  // Always wrapped: unwrapping when the preview empties would remount the open panel and close it.
  return (
    <Tooltip
      title={named ? undefined : name}
      content={named ? name : preview}
      side={named ? 'top' : 'bottom'}
      disabled={open || (preview === undefined && !named)}
    >
      {body}
    </Tooltip>
  );
});
