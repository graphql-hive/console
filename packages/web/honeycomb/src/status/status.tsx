import type { ReactElement, ReactNode } from 'react';
import { statusStyles } from './status.css';

export type StatusProps = {
  tone?: keyof typeof statusStyles.dot;
  /** The word that names the state. The dot alone never carries the meaning. */
  children: ReactNode;
};

/** A state as a dot and a word, never a filled pill. */
export function Status({ tone = 'neutral', children }: StatusProps): ReactElement {
  return (
    <span className={statusStyles.status}>
      <span className={statusStyles.dot[tone]} />
      {children}
    </span>
  );
}
