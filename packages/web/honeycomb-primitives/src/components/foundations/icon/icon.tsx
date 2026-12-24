import type { ReactElement } from 'react';
import { glyphs } from './glyphs';
import { iconStyles } from './icon.css';

export type IconName = keyof typeof glyphs;

export const iconNames = Object.keys(glyphs) as IconName[];

export type IconProps = {
  name: IconName;
  /** Width and height in px at the default font size. Figma draws icons at 16 and 12. */
  size?: number;
  /** Names the icon for assistive technology. Leave it out when the icon sits beside its label. */
  label?: string;
};

export function Icon({ name, size = 16, label }: IconProps): ReactElement {
  const rem = `${size / 16}rem`;

  return (
    <svg
      className={iconStyles.icon}
      viewBox="0 0 16 16"
      width={rem}
      height={rem}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {glyphs[name].map(d => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
