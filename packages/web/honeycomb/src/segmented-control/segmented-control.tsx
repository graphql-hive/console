import { createContext, useContext, type ReactElement, type ReactNode } from 'react';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Count } from '../count/count';
import { Icon, type IconName } from '../icon/icon';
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
  children: ReactNode;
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
  children,
  ...rest
}: SegmentedControlProps): ReactElement {
  return (
    <SizeContext.Provider value={size}>
      <ToggleGroup
        {...rest}
        className={styles.track()}
        value={value === undefined ? undefined : [value]}
        defaultValue={defaultValue === undefined ? undefined : [defaultValue]}
        onValueChange={next => {
          // Pressing the selected segment again would clear it; a segmented control keeps one.
          if (next.length > 0) {
            onValueChange?.(String(next[0]));
          }
        }}
      >
        {children}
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
        /** A 16px icon before the label, in the label's colour. */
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
