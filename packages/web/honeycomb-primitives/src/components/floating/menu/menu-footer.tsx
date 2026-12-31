import type { ReactElement, ReactNode } from 'react';
import { KeyCombo } from '../../primitives/kbd/kbd';
import { ActionLink, type LinkAction } from '../../primitives/link/link';
import { menuFooterStyles } from './menu-footer.css';

/** One key hint in a footer: one or two keys, and what they do in a word or two. */
export type MenuHintEntry = { keys: readonly string[]; label: ReactNode };

export type MenuFooterProps = {
  /** Key hints, read from the start. */
  hints?: readonly (MenuHintEntry | false | undefined)[];
  /** One more hint pushed to the end of the row. */
  endHint?: MenuHintEntry;
  /** A link pushed to the end of the row. */
  link?: LinkAction;
  /**
   * `dense` is for a popover that already has padding of its own, such as a menu: the footer keeps
   * its rule and drops most of its own padding.
   */
  density?: 'default' | 'dense';
};

/** The footer of a popover: key hints, and one more hint or a link at the end. */
export function MenuFooter({
  hints = [],
  endHint,
  link,
  density = 'default',
}: MenuFooterProps): ReactElement {
  const hint = ({ keys, label }: MenuHintEntry) => (
    <span key={keys.join(' ')} className={menuFooterStyles.hint}>
      <KeyCombo keys={keys} />
      {label}
    </span>
  );
  return (
    <div className={menuFooterStyles.footer[density]}>
      {hints.map(entry => (entry ? hint(entry) : null))}
      <span className={menuFooterStyles.spacer} />
      {endHint ? hint(endHint) : null}
      {link ? <ActionLink kind="internal" action={link} /> : null}
    </div>
  );
}
