import type { ReactElement, ReactNode } from 'react';
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { space } from '@graphql-hive/design-tokens';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { floatingStyles } from '../floating/floating.css';

export type TooltipProps = {
  /** What the tip says. Keep it to a few words; it is not reachable by touch. */
  content: ReactNode;
  /** The keys that do what the control does. The tip then stays on one line. */
  keys?: readonly string[];
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Milliseconds of hover before the tip opens. */
  delay?: number;
  /** Turns the tip off without unwrapping the control. */
  disabled?: boolean;
  /** Pass `true` to keep the tip up, for a note that stays beside the control. */
  open?: boolean;
  /** Pass `false` to keep the tip up when the control is clicked, for a tip that confirms the click. */
  closeOnClick?: boolean;
  /** The element the tip describes. It must take a ref and spread its props. */
  children: ReactElement<Record<string, unknown>>;
};

/** A short label that shows on hover and keyboard focus, with the control's shortcut when it has one. */
export function Tooltip({
  content,
  keys,
  side = 'top',
  delay,
  disabled = false,
  open,
  closeOnClick,
  children,
}: TooltipProps): ReactElement {
  return (
    <BaseTooltip.Root disabled={disabled} open={open}>
      <BaseTooltip.Trigger render={children} delay={delay} closeOnClick={closeOnClick} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          side={side}
          sideOffset={space[1.5]}
          className={floatingStyles.positioner}
        >
          <BaseTooltip.Popup
            className={floatingStyles.floating({ kind: keys ? 'shortcut' : 'tip' })}
          >
            {content}
            {keys ? <KeyCombo keys={keys} /> : null}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
