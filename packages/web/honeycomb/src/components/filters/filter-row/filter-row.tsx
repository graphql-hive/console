import { useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import {
  Button,
  Count,
  FilterChip,
  FilterChipSeparator,
  Icon,
  Popover,
  Row,
  type ButtonAction,
  type FilterChipProps,
  type FilterPopover,
} from '@graphql-hive/honeycomb-primitives';
import { filterChipStyles } from '@graphql-hive/honeycomb-primitives/components/primitives/filter-chip/filter-chip.css';
import { filterRowStyles } from './filter-row.css';

export type { FilterChipProps, FilterPopover };

export type FilterRowLabels = {
  /** Names the row for assistive technology: "Filters". */
  row: string;
  /** The button that starts the row: "Filter". */
  filter: string;
  /** Names a chip's clear button: `name => "Remove the Client filter"`. */
  remove: (name: string) => string;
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
      <FilterChipSeparator />
      <button type="button" className={filterChipStyles.clear} aria-label={label} onClick={onClick}>
        <Icon name="x" size={14} />
      </button>
    </>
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
    <Row
      gap={2}
      wrap
      render={
        <div
          ref={row}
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
        />
      }
    >
      {saved ? (
        <div ref={savedChip} className={filterChipStyles.chip}>
          <Opens
            label={labels.filter}
            panel={menu}
            anchor={savedChip}
            trigger={
              <button type="button" className={filterChipStyles.valueButton}>
                <span className={filterChipStyles.text}>{saved.name}</span>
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
    </Row>
  );
}
