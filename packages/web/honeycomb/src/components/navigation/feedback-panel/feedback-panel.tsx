import { useRef, useState, type ReactElement } from 'react';
import { MenuPanelHead, Popover } from '@graphql-hive/honeycomb-primitives';
import { Scroller } from '@graphql-hive/honeycomb-primitives/scroller';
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
    <Popover
      kind="panel"
      trigger={trigger}
      label={title}
      align="end"
      open={open ?? inner}
      onOpenChange={next => {
        setInner(next);
        onOpenChange?.(next);
      }}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      keepMounted
      popupRef={popup}
      initialFocus={() => message.current ?? popup.current}
      className={feedbackPanelStyles.panel}
    >
      <MenuPanelHead>{title}</MenuPanelHead>
      <Scroller focusable={false}>
        <div className={feedbackPanelStyles.body}>
          <FeedbackForm {...form} messageRef={message} />
        </div>
      </Scroller>
    </Popover>
  );
}
