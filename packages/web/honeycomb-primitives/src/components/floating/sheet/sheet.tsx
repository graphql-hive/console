import { useRef, type ReactElement, type ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { firstControl } from '../../../hooks/first-control';
import { Row } from '../../layouts/row/row';
import { Scroller } from '../../layouts/scroll-area/scroll-area';
import { Button, type ButtonAction } from '../../primitives/button/button';
import { Kbd } from '../../primitives/kbd/kbd';
import { floatingStyles } from '../floating/floating.css';
import { sheetStyles as styles } from './sheet.css';

export type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What the sheet holds: "Operation details", "New access token". */
  title: ReactNode;
  /** A sentence or two under the title. */
  description?: ReactNode;
  /** The details of a row, or a form too long for a dialog. */
  children?: ReactNode;
  /** Buttons under the content: Cancel (`secondary`) first, then one `primary` or `danger`. */
  actions?: readonly ButtonAction[];
  /**
   * The content takes the sheet's whole height and scrolls itself, for a form in steps that keeps
   * its buttons at the bottom.
   */
  fill?: boolean;
  labels: {
    /** Names the close button: "Close". */
    close: string;
    /** The key beside the close button: "esc". */
    closeKey: string;
  };
};

/**
 * A sheet along the end edge of the window, over the page, for the details of a row or a longer
 * form. The page behind is tinted and stays readable. <kbd>esc</kbd>, the close button and a click
 * outside close it, and the focus goes back to what opened it.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions,
  fill = false,
  labels,
}: SheetProps): ReactElement {
  const content = useRef<HTMLDivElement>(null);
  // A sheet that fills leaves the scrolling to what is inside it.
  const body = (
    <div className={fill ? styles.innerFill : styles.inner}>
      <Row gap={3} align="start">
        <BaseDialog.Title className={styles.title}>{title}</BaseDialog.Title>
        <span className={styles.close}>
          <Kbd size="sm">{labels.closeKey}</Kbd>
          <BaseDialog.Close
            render={<Button iconOnly variant="ghost" size="sm" icon="x" label={labels.close} />}
          />
        </span>
      </Row>
      {description ? (
        <BaseDialog.Description className={styles.description}>
          {description}
        </BaseDialog.Description>
      ) : null}
      <div ref={content} className={fill ? styles.contentFill : styles.content}>
        {children}
      </div>
      {actions?.length ? (
        <div className={styles.actions}>
          {actions.map(({ label, ...action }, index) => (
            <Button key={index} {...action}>
              {label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
  return (
    <BaseDialog.Root open={open} onOpenChange={next => onOpenChange(next)}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.underlay} />
        <BaseDialog.Popup
          className={`${floatingStyles.floating({ kind: 'sheet' })} ${styles.popup}`}
          // A form's first field takes the focus. Without one, the close button does.
          initialFocus={() =>
            firstControl(content.current, ['input', 'textarea', 'select', '[role="combobox"]']) ??
            true
          }
        >
          {fill ? body : <Scroller focusable={false}>{body}</Scroller>}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
