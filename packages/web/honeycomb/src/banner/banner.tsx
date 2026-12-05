import type { ReactElement, ReactNode } from 'react';
import { Button, type ButtonAction } from '../button/button';
import { ActionLink, type LinkAction } from '../link/link';
import * as styles from './banner.css';

export type BannerProps = {
  tone?: keyof typeof styles.banner;
  /** The first few words, set bold: what happened. */
  lead?: ReactNode;
  /** The rest of the sentence. */
  children: ReactNode;
  /** A trailing link. */
  link?: LinkAction;
  /** A trailing action, drawn as a small button. */
  action?: ButtonAction;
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
      {link ? <ActionLink kind="inline" action={link} /> : null}
      {action ? (
        <Button
          size="sm"
          variant={action.variant}
          icon={action.icon}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      ) : null}
      {onDismiss ? (
        <Button iconOnly variant="ghost" size="sm" icon="x" label="Dismiss" onClick={onDismiss} />
      ) : null}
    </div>
  );
}
