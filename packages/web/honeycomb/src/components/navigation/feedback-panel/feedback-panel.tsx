import { useRef, useState, type ReactElement } from 'react';
import { Popover as BasePopover } from '@base-ui/react/popover';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
import { MenuPanelHead } from '../../floating/menu/menu-panel';
import { FeedbackForm, type FeedbackFormProps } from './feedback-form';
import { feedbackPanelStyles } from './feedback-panel.css';

export type FeedbackPanelProps = Omit<FeedbackFormProps, 'messageRef'> & {
  /** The panel's title, such as "Feedback". */
  title: string;
  /** The megaphone Button in the Header. */
  trigger: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The gap between the trigger and the panel. In the Header, pass `headerOffset.sm`. */
  sideOffset?: number;
  /** Moves the panel along the trigger's edge, to line its end up with the Header's. */
  alignOffset?: number;
};

/** The panel the megaphone opens: the FeedbackForm under a title. A draft survives closing it. */
export function FeedbackPanel({
  title,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  sideOffset,
  alignOffset,
  ...form
}: FeedbackPanelProps): ReactElement {
  const [inner, setInner] = useState(defaultOpen ?? false);
  const message = useRef<HTMLElement | null>(null);
  const popup = useRef<HTMLDivElement>(null);

  return (
    <BasePopover.Root
      open={open ?? inner}
      onOpenChange={next => {
        setInner(next);
        onOpenChange?.(next);
      }}
    >
      <BasePopover.Trigger render={trigger} />
      <BasePopover.Portal keepMounted>
        <BasePopover.Positioner
          side="bottom"
          align="end"
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          className={floatingStyles.positioner}
        >
          <BasePopover.Popup
            ref={popup}
            aria-label={title}
            initialFocus={() => message.current ?? popup.current}
            className={`${floatingStyles.floating({ kind: 'panel' })} ${feedbackPanelStyles.panel}`}
          >
            <MenuPanelHead>{title}</MenuPanelHead>
            <Scroller focusable={false}>
              <div className={feedbackPanelStyles.body}>
                <FeedbackForm {...form} messageRef={message} />
              </div>
            </Scroller>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
