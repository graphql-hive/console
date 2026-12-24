import type { ReactElement } from 'react';
import { names } from './icon-names';
import { iconStyles } from './icon.css';

export type IconName = (typeof names)[number];

export const iconNames: IconName[] = [...names];

// One file for every icon, fetched once and cached, so no path data is in the JS bundle. It has to
// be served from the page's own origin: a browser does not load `<use>` from another one.
const sprite = new URL('./icons.svg', import.meta.url).href;

export type IconProps = {
  name: IconName;
  /** Width and height in px at the default font size. Icons are drawn at 16 and 12. */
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
      <use href={`${sprite}#${name}`} />
    </svg>
  );
}
