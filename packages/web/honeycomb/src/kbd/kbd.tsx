import { Fragment, type ReactElement, type ReactNode } from 'react';
import { kbdStyles } from './kbd.css';

export type KbdProps = {
  /** `sm` goes in menu rows, `md` in footers and shortcut lists. */
  size?: 'md' | 'sm';
  /** The legend on the key: a letter, a word like Esc, or a symbol like ⌘. */
  children: ReactNode;
};

/** One keyboard key, drawn as a keycap. */
export function Kbd({ size = 'md', children }: KbdProps): ReactElement {
  return <kbd className={kbdStyles.kbd({ size })}>{children}</kbd>;
}

export type KeyComboProps = {
  /** One to three keys, in the order they are pressed. */
  keys: readonly string[];
  /**
   * The word between the keys, such as "then", for keys pressed one after another (G then O), not
   * held together (⌘ K).
   */
  then?: string;
  size?: KbdProps['size'];
};

/** A shortcut as keycaps: one key, a chord, or a sequence. */
export function KeyCombo({ keys, then, size = 'md' }: KeyComboProps): ReactElement {
  return (
    <span className={kbdStyles.combo}>
      {keys.map((key, index) => (
        <Fragment key={key}>
          {then && index > 0 ? <span className={kbdStyles.then}>{then}</span> : null}
          <Kbd size={size}>{key}</Kbd>
        </Fragment>
      ))}
    </span>
  );
}
