import type { ReactElement, ReactNode } from 'react';
import { statusStyles } from './status.css';

export type StatusProps = {
  tone?: keyof typeof statusStyles.dot;
  /** The word that names the state. The dot alone never carries the meaning. */
  children: ReactNode;
  /** Shows the dot alone where a row has no room for the word. The word is still read out. */
  labelHidden?: boolean;
};

/** A state as a dot and a word, never a filled pill. */
export function Status({
  tone = 'neutral',
  children,
  labelHidden = false,
}: StatusProps): ReactElement {
  return (
    <span className={statusStyles.status}>
      <span className={statusStyles.dot[tone]} />
      <span className={labelHidden ? statusStyles.hidden : statusStyles.label}>{children}</span>
    </span>
  );
}
