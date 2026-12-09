import type { ReactElement, ReactNode } from 'react';
import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Button, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { dialogStyles } from './dialog.css';

export type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What happens, as a question or a statement: "Delete On-call?". */
  title: ReactNode;
  /** What it means and what can't be undone, in a sentence or two. */
  children?: ReactNode;
  /**
   * A Form under the sentence, for a short form. Give the Form its own `actions` and no title,
   * and leave `actions` out here, so Enter in a field and the button both submit it.
   */
  content?: ReactNode;
  /** Buttons at the end: Cancel (`secondary`) first, then one `primary` or `danger`. */
  actions?: readonly ButtonAction[];
  /**
   * For a confirmation that has to be answered. A click outside doesn't close it; Cancel and
   * <kbd>esc</kbd> still do.
   */
  alert?: boolean;
  /**
   * `false` for something that must be acted on inside the dialog, such as a token shown once:
   * neither <kbd>esc</kbd> nor a click outside closes it, and only the app does, by `open`.
   */
  dismissible?: boolean;
  /** `sm` is a confirmation, `md` a form, `lg` a form with a list in it. */
  size?: 'sm' | 'md' | 'lg';
};

/** A dialog over a scrim, in the middle of the window, for a confirmation or a short form. */
export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  content,
  actions,
  alert,
  dismissible = true,
  size = 'sm',
}: DialogProps): ReactElement {
  const Base = alert || !dismissible ? BaseAlertDialog : BaseDialog;

  return (
    <Base.Root
      open={open}
      onOpenChange={next => (dismissible || next ? onOpenChange(next) : undefined)}
    >
      <Base.Portal>
        <Base.Backdrop className={floatingStyles.scrim} />
        <Base.Popup
          className={`${floatingStyles.floating({ kind: 'dialog' })} ${dialogStyles.popup} ${dialogStyles.size[size]}`}
        >
          <Scroller focusable={false}>
            <div className={dialogStyles.inner}>
              <Base.Title className={dialogStyles.title}>{title}</Base.Title>
              {children ? (
                <Base.Description className={dialogStyles.body}>{children}</Base.Description>
              ) : null}
              {content}
              {actions?.length ? (
                <div className={dialogStyles.actions}>
                  {actions.map(({ label, ...action }, index) => (
                    <Button key={index} {...action}>
                      {label}
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
          </Scroller>
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
