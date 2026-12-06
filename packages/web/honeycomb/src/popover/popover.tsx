import type { ReactElement, ReactNode } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { space } from '@graphql-hive/design-tokens';
import { floatingStyles } from '../floating/floating.css';

export type PopoverProps = {
  /** The element that opens the popover. It must take a ref and spread its props. */
  trigger: ReactElement<Record<string, unknown>>;
  /** `menu` has an edge and padding for a short list or form; `panel` has neither, for content that brings its own layout. */
  kind?: 'menu' | 'panel';
  /** What the popover is, for assistive technology. */
  label: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
};

/** Content that floats beside the element that opened it, and closes on Escape or a click outside. */
export function Popover({
  trigger,
  kind = 'menu',
  label,
  side = 'bottom',
  align = 'start',
  open,
  defaultOpen,
  onOpenChange,
  children,
}: PopoverProps): ReactElement {
  return (
    <BasePopover.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange ? next => onOpenChange(next) : undefined}
    >
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal>
        <BasePopover.Positioner
          side={side}
          align={align}
          sideOffset={space[1.5]}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup aria-label={label} className={floatingStyles.floating({ kind })}>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
