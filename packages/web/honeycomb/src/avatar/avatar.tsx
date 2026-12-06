import { forwardRef, type ReactElement } from 'react';
import { Button as BaseButton } from '@base-ui/react/button';
import { avatarStyles } from './avatar.css';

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
      className={avatarStyles.avatar({ shape, size })}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {initials ?? initialsOf(name)}
    </span>
  );
}

export type AvatarButtonProps = Omit<BaseButton.Props, 'className' | 'style' | 'children'> &
  Pick<AvatarProps, 'name' | 'initials'> & {
    /** Says what the button opens, such as "Account". */
    label: string;
  };

/** A person's avatar as a button, for the account menu at the end of the header. */
export const AvatarButton = forwardRef<HTMLElement, AvatarButtonProps>(function AvatarButton(
  { name, initials, label, ...rest },
  ref,
) {
  return (
    <BaseButton ref={ref} {...rest} aria-label={label} className={avatarStyles.button}>
      <Avatar name={name} initials={initials} />
    </BaseButton>
  );
});
