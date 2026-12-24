import { useRef, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Tooltip } from '../../floating/tooltip/tooltip';
import { Icon, type IconName } from '../../foundations/icon/icon';
import { Count } from '../count/count';
import { useActiveRect } from './use-active-rect';
import { segmentStyles } from './segment.css';

type Size = 'md' | 'sm';

export type SegmentedControlProps = {
  /**
   * The selected segment's value. The app holds it and changes it on `onValueChange`.
   * `undefined` is for nothing picked yet.
   */
  value: string | undefined;
  /** Called with the newly selected value. One segment is always selected. */
  onValueChange: (value: string) => void;
  /** `sm` is for filters and rows of page controls. */
  size?: Size;
  disabled?: boolean;
  /** Names the group for assistive technology, for example "Time range". */
  'aria-label': string;
  /** The id of text that says more about the control, such as why an option is off. */
  'aria-describedby'?: string;
  /** The segments, in order. */
  options: readonly SegmentedControlOption[];
};

export type SegmentedControlOption = {
  value: string;
  /** The segment's label. With `iconOnly` it is the segment's tooltip and its name for assistive technology. */
  label: string;
  /** A 16px icon before the label, in the label's color. */
  icon?: IconName;
  /** Shows the icon alone. */
  iconOnly?: boolean;
  /**
   * With `iconOnly`, a line under the label in the tooltip, for an icon whose label needs a word of
   * explanation. It is also announced as the segment's description.
   */
  description?: string;
  /** A number shown after the label. */
  count?: ReactNode;
  disabled?: boolean;
};

type SegmentedControlItemProps = SegmentedControlOption & { size: Size };

function SegmentedControlItem({
  size,
  value,
  label,
  icon,
  iconOnly,
  description,
  count,
  disabled,
}: SegmentedControlItemProps): ReactElement {
  const alone = !!(iconOnly && icon);
  const segment = (
    <Toggle
      value={value}
      disabled={disabled}
      aria-label={alone ? label : undefined}
      className={segmentStyles.segment({ size, iconOnly: alone })}
    >
      {icon ? <Icon name={icon} /> : null}
      {alone ? null : label}
      {alone || count === undefined ? null : <Count tone="accent">{count}</Count>}
    </Toggle>
  );
  if (!alone) {
    return segment;
  }
  return description === undefined ? (
    <Tooltip content={label}>{segment}</Tooltip>
  ) : (
    <Tooltip title={label} content={description} describes>
      {segment}
    </Tooltip>
  );
}

/**
 * One option out of a few, in a track. Use it to set a value or filter one list; to switch which
 * view is shown, use Tabs with `variant="track"`. A view switch in a pane's head or a toolbar, where
 * the views don't sit right under it, or one with icon-only segments, stays a SegmentedControl.
 */
export function SegmentedControl({
  value,
  onValueChange,
  size = 'md',
  options,
  ...rest
}: SegmentedControlProps): ReactElement {
  const track = useRef<HTMLDivElement>(null);
  const active = useActiveRect(track, '[data-pressed]');

  return (
    <ToggleGroup
      {...rest}
      ref={track}
      className={segmentStyles.track()}
      style={
        active
          ? ({
              '--active-tab-left': `${active.left}px`,
              '--active-tab-top': `${active.top}px`,
              '--active-tab-width': `${active.width}px`,
              '--active-tab-height': `${active.height}px`,
            } as CSSProperties)
          : undefined
      }
      value={value === undefined ? [] : [value]}
      onValueChange={next => {
        // Pressing the selected segment again is refused: one is always selected.
        if (next.length > 0) {
          onValueChange(String(next[0]));
        }
      }}
    >
      {options.map(option => (
        <SegmentedControlItem key={option.value} size={size} {...option} />
      ))}
      {active ? <span className={segmentStyles.thumb} /> : null}
    </ToggleGroup>
  );
}
