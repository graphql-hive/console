import type { ReactElement, ReactNode } from 'react';
import { countStyles } from './count.css';

export type CountProps = {
  /** `accent` sits inside a segmented control item; `neutral` beside a group or section name. */
  tone?: 'accent' | 'neutral';
  children: ReactNode;
};

/** A number in a chip. */
export function Count({ tone = 'neutral', children }: CountProps): ReactElement {
  return <span className={countStyles.count({ tone })}>{children}</span>;
}
