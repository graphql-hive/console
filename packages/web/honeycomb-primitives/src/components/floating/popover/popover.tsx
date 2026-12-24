import type { KeyboardEvent, ReactElement, ReactNode, Ref, RefObject } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import { floatingStyles } from '../floating/floating.css';
import { popoverStyles } from './popover.css';

export type PopoverProps = {
  /**
   * The element that opens the popover. It must take a ref and spread its props. Leave it out for a
   * popover something else opens, such as a menu row: pass `open` and the `anchor` to sit beside.
   */
  trigger?: ReactElement<Record<string, unknown>>;
  /**
   * `menu` has an edge and padding for a short list or form; `panel` has neither, for content that
   * brings its own layout; `dialog` is 420 wide with a dialog's padding, for a form that drops down
   * from a page action.
   */
  kind?: 'menu' | 'panel' | 'dialog';
  /** What the popover is, for assistive technology. */
  label: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  /** The element to line up with when it is not the trigger, such as the chip a trigger sits in. */
  anchor?: RefObject<Element | null>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Space between the popover and its anchor, in px, over the kind's own. */
  sideOffset?: number;
  /** Shifts the popover along its anchor, in px. */
  alignOffset?: number;
  /** Where focus goes on open, or `false` to leave it where it is. The first control by default. */
  initialFocus?: BasePopover.Popup.Props['initialFocus'];
  /** Where focus goes on close, or `false` to leave it. The trigger by default. */
  finalFocus?: BasePopover.Popup.Props['finalFocus'];
  /** `form` is 400 wide and a column, so a head stays put while the form under it scrolls. */
  size?: 'form';
  /** Keeps the content in the page while closed, so what is typed in it stays. */
  keepMounted?: boolean;
  popupRef?: Ref<HTMLDivElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onKeyDownCapture?: (event: KeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
};

/** Content that floats beside the element that opened it, and closes on Escape or a click outside. */
export function Popover({
  trigger,
  kind = 'menu',
  label,
  side = 'bottom',
  align = 'start',
  anchor,
  open,
  defaultOpen,
  onOpenChange,
  sideOffset,
  alignOffset,
  initialFocus,
  finalFocus,
  size,
  keepMounted,
  popupRef,
  onKeyDown,
  onKeyDownCapture,
  children,
}: PopoverProps): ReactElement {
  const surface =
    kind === 'dialog'
      ? `${floatingStyles.floating({ kind })} ${popoverStyles.dialog}`
      : floatingStyles.floating({ kind });
  return (
    <BasePopover.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange ? next => onOpenChange(next) : undefined}
    >
      {trigger ? <BasePopover.Trigger render={trigger} /> : null}
      <BasePopover.Portal keepMounted={keepMounted}>
        <BasePopover.Positioner
          side={side}
          align={align}
          anchor={anchor}
          sideOffset={sideOffset ?? (kind === 'dialog' ? space[2] : space[1.5])}
          alignOffset={alignOffset}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            ref={popupRef}
            aria-label={label}
            initialFocus={initialFocus}
            finalFocus={finalFocus}
            onKeyDown={onKeyDown}
            onKeyDownCapture={onKeyDownCapture}
            className={size ? `${surface} ${popoverStyles[size]}` : surface}
          >
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
