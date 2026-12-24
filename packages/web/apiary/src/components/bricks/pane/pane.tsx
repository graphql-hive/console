import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { paneStyles as styles, type PaneHeadKind } from './pane.css';

export type PaneProps = Omit<ComponentProps<'div'>, 'className' | 'style'> & {
  /** `raised` for a pane that sits over the others, such as the Lab panel. */
  surface?: 'surface' | 'raised';
  /** Names the pane and makes it a region, so assistive technology can go straight to it. */
  label?: string;
};

/** The bordered box every Apiary pane is drawn in. */
export const Pane = ({ surface = 'surface', label, ...rest }: PaneProps): ReactElement => (
  <div
    {...rest}
    {...(label === undefined ? {} : { role: 'region', 'aria-label': label })}
    className={styles[surface]}
  />
);

export type PaneHeadProps = {
  /** Which bar this is. Each has the height, padding and gap that suit what it holds. */
  kind: PaneHeadKind;
  children: ReactNode;
};

/** The bar across the top of a pane, ruled off from what is under it. */
export const PaneHead = ({ kind, children }: PaneHeadProps): ReactElement => (
  <div className={styles.head({ kind })}>{children}</div>
);

export type PaneNoteProps = { children: ReactNode };

/** A sentence under a pane's head, about everything below it. */
export const PaneNote = ({ children }: PaneNoteProps): ReactElement => (
  <div className={styles.note}>{children}</div>
);

export type PaneMessageProps = {
  title?: string;
  body: ReactNode;
  /** A line of code under the body, such as the error a server sent. */
  detail?: string;
  /** A way on, such as an ActionLink or a Button. */
  action?: ReactNode;
};

/** What a pane shows in place of its content: nothing run yet, no schema, nothing open. */
export const PaneMessage = ({ title, body, detail, action }: PaneMessageProps): ReactElement => (
  <div className={styles.message}>
    {title ? <div className={styles.messageTitle}>{title}</div> : null}
    <div className={styles.messageBody}>{body}</div>
    {detail ? <div className={styles.messageDetail}>{detail}</div> : null}
    {action}
  </div>
);
