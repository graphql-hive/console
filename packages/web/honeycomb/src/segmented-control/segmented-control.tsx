import {
  createContext,
  useContext,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Count } from '../count/count';
import { Icon, type IconName } from '../icon/icon';
import { useActiveRect } from './use-active-rect';
import * as styles from './segment.css';

type Size = 'md' | 'sm';

const SizeContext = createContext<Size>('md');

export type SegmentedControlProps = {
  /** The selected segment's value. Leave it out and pass `defaultValue` to let the control keep it. */
  value?: string;
  defaultValue?: string;
  /** Called with the newly selected value. One segment is always selected. */
  onValueChange?: (value: string) => void;
  /** `sm` is for filters and rows of page controls. */
  size?: Size;
  disabled?: boolean;
  /** Names the group for assistive technology, for example "Time range". */
  'aria-label': string;
  /** The segments, in order. */
  options?: readonly SegmentedControlOption[];
  /** Segments as elements. `options` replaces this. */
  children?: ReactNode;
};

export type SegmentedControlOption = {
  value: string;
  /** The segment's label. With `iconOnly` it only names the segment for assistive technology. */
  label: string;
  /** A 16px icon before the label, in the label's color. */
  icon?: IconName;
  /** Shows the icon alone. */
  iconOnly?: boolean;
  /** A number shown after the label. */
  count?: ReactNode;
  disabled?: boolean;
};

/**
 * One option out of a few, in a track. Use it to set a value or filter one list; to switch which
 * view is shown, use Tabs with `variant="track"`.
 */
export function SegmentedControl({
  value,
  defaultValue,
  onValueChange,
  size = 'md',
  options,
  children,
  ...rest
}: SegmentedControlProps): ReactElement {
  // Kept here even when the caller doesn't control it, so that pressing the selected segment
  // again can be refused: a segmented control always has one selected.
  const [own, setOwn] = useState(defaultValue);
  const selected = value ?? own;
  const track = useRef<HTMLDivElement>(null);
  const active = useActiveRect(track, '[data-pressed]');

  return (
    <SizeContext.Provider value={size}>
      <ToggleGroup
        {...rest}
        ref={track}
        className={styles.track()}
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
        value={selected === undefined ? [] : [selected]}
        onValueChange={next => {
          if (next.length === 0) {
            return;
          }
          setOwn(String(next[0]));
          onValueChange?.(String(next[0]));
        }}
      >
        {options
          ? options.map(({ label, icon, iconOnly, count, ...option }) =>
              iconOnly && icon ? (
                <Segment key={option.value} {...option} icon={icon} label={label} />
              ) : (
                <Segment key={option.value} {...option} icon={icon} count={count}>
                  {label}
                </Segment>
              ),
            )
          : children}
        {active ? <span className={styles.thumb} /> : null}
      </ToggleGroup>
    </SizeContext.Provider>
  );
}

type SegmentShared = {
  value: string;
  disabled?: boolean;
};

export type SegmentProps = SegmentShared &
  (
    | {
        /** A 16px icon before the label, in the label's color. */
        icon?: IconName;
        /** A number shown after the label. */
        count?: ReactNode;
        children: ReactNode;
        label?: never;
      }
    | {
        icon: IconName;
        /** What the segment selects, for assistive technology. An icon alone says nothing. */
        label: string;
        children?: never;
        count?: never;
      }
  );

export function Segment(props: SegmentProps): ReactElement {
  const size = useContext(SizeContext);
  const iconOnly = props.children === undefined;

  return (
    <Toggle
      value={props.value}
      disabled={props.disabled}
      aria-label={props.label}
      className={styles.segment({ size, iconOnly })}
    >
      {props.icon ? <Icon name={props.icon} /> : null}
      {props.children}
      {props.count === undefined ? null : <Count tone="accent">{props.count}</Count>}
    </Toggle>
  );
}
