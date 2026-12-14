import type { ReactElement } from 'react';
import { Icon, type IconProps } from './icon';

export type DisclosureCaretProps = {
  /** Points down while what it shows is open, to the end while it is closed. */
  open: boolean;
  size?: IconProps['size'];
};

/** The caret before something that opens and closes in place: a tree row, a group, a block. */
export function DisclosureCaret({ open, size }: DisclosureCaretProps): ReactElement {
  return <Icon name={open ? 'caret-down' : 'caret-right'} size={size} />;
}
