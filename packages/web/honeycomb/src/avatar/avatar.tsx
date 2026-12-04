import type { ReactElement } from 'react';
import * as styles from './avatar.css';

export type AvatarProps = {
  /** Who or what this is. The initials come from its first two words. */
  name: string;
  /** `circle` is a person, `square` an organization. */
  shape?: 'circle' | 'square';
  size?: 'md' | 'sm' | 'xs';
  /** Overrides the initials taken from `name`. One or two characters. */
  initials?: string;
  /** Names the avatar for assistive technology. Leave it out when the name is shown beside it. */
  label?: string;
};

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/[\s._-]+/)
    .slice(0, 2)
    .map(word => [...word][0] ?? '')
    .join('');

/** Initials on a chip. */
export function Avatar({
  name,
  shape = 'circle',
  size = 'md',
  initials,
  label,
}: AvatarProps): ReactElement {
  return (
    <span
      className={styles.avatar({ shape, size })}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {initials ?? initialsOf(name)}
    </span>
  );
}
