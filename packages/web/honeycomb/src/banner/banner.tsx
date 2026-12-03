import type { ReactElement, ReactNode } from 'react';
import { Button } from '../button/button';
import * as styles from './banner.css';

export type BannerProps = {
  tone?: keyof typeof styles.banner;
  /** The first few words, set bold: what happened. */
  lead?: ReactNode;
  /** The rest of the sentence. */
  children: ReactNode;
  /** A trailing link, usually `<Link kind="inline">`. */
  link?: ReactNode;
  /** A trailing action, usually `<Button size="sm">`. */
  action?: ReactNode;
  /** Shows a dismiss control and is called when it is pressed. */
  onDismiss?: () => void;
};

/** A message across the top of the content it is about. A danger banner is announced at once. */
export function Banner({
  tone = 'info',
  lead,
  children,
  link,
  action,
  onDismiss,
}: BannerProps): ReactElement {
  return (
    <div className={styles.banner[tone]} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className={styles.dot[tone]} />
      <p className={styles.message}>
        {lead ? <strong className={styles.lead}>{lead}</strong> : null}
        {lead ? ' ' : null}
        {children}
      </p>
      {link}
      {action}
      {onDismiss ? (
        <Button iconOnly variant="ghost" size="sm" icon="x" label="Dismiss" onClick={onDismiss} />
      ) : null}
    </div>
  );
}
