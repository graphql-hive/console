import type { ReactElement, ReactNode } from 'react';
import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { Button, type ButtonAction } from '../button/button';
import * as floating from '../floating/floating.css';
import * as styles from './dialog.css';

export type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What happens, as a question or a statement: "Delete On-call?". */
  title: ReactNode;
  /** What it means and what can't be undone, in a sentence or two. */
  children?: ReactNode;
  /** Buttons at the end: Cancel (`secondary`) first, then one `primary` or `danger`. */
  actions?: readonly ButtonAction[];
  /**
   * For a confirmation that has to be answered. A click outside doesn't close it; Cancel and
   * <kbd>esc</kbd> still do.
   */
  alert?: boolean;
};

/** A dialog over a scrim, in the middle of the window, for a confirmation or a short form. */
export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  actions,
  alert,
}: DialogProps): ReactElement {
  const Base = alert ? BaseAlertDialog : BaseDialog;

  return (
    <Base.Root open={open} onOpenChange={next => onOpenChange(next)}>
      <Base.Portal>
        <Base.Backdrop className={floating.scrim} />
        <Base.Popup className={`${floating.floating({ kind: 'dialog' })} ${styles.popup}`}>
          <Base.Title className={styles.title}>{title}</Base.Title>
          {children ? (
            <Base.Description className={styles.body}>{children}</Base.Description>
          ) : null}
          {actions?.length ? (
            <div className={styles.actions}>
              {actions.map(({ label, ...action }, index) => (
                <Button key={index} {...action}>
                  {label}
                </Button>
              ))}
            </div>
          ) : null}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
