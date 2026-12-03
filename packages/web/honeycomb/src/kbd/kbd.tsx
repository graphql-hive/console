import type { ReactElement, ReactNode } from 'react';
import * as styles from './kbd.css';

export type KbdProps = {
  /** `sm` goes in menu rows, `md` in footers and shortcut lists. */
  size?: 'md' | 'sm';
  /** The legend on the key: a letter, a word like Esc, or a symbol like ⌘. */
  children: ReactNode;
};

/** One keyboard key, drawn as a keycap. */
export function Kbd({ size = 'md', children }: KbdProps): ReactElement {
  return <kbd className={styles.kbd({ size })}>{children}</kbd>;
}
