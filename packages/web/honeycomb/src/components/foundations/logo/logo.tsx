import type { ReactElement } from 'react';
import { logoStyles } from './logo.css';

// Path data exported from the Figma Logo component (Components / Foundations).
const kinds = {
  mark: {
    width: 24,
    paths: [
      'M16.8 0H7.2L0 7.2V16.8L7.2 24H16.8L24 16.8V7.2L16.8 0ZM22.47 13.31L13.31 22.47C12.96 22.82 12.49 23.01 12 23.01C11.51 23.01 11.04 22.82 10.69 22.47L1.53 13.31C1.36 13.14 1.22 12.93 1.13 12.71C1.04 12.48 0.99 12.24 0.99 12C0.99 11.76 1.04 11.52 1.13 11.29C1.22 11.07 1.36 10.86 1.53 10.69L10.69 1.53C10.86 1.36 11.07 1.22 11.29 1.13C11.52 1.04 11.76 0.99 12 0.99C12.24 0.99 12.48 1.04 12.71 1.13C12.93 1.22 13.14 1.36 13.31 1.53L22.47 10.69C22.81 11.04 23.01 11.51 23.01 12C23.01 12.49 22.81 12.96 22.47 13.31Z',
      'M12 9.49L9.49 12L12 14.51L14.51 12L12 9.49Z',
    ],
  },
  wordmark: {
    width: 73,
    paths: [
      'M17 0H7.28L0 7.2V16.8L7.28 24H17L24.29 16.8V7.2L17 0ZM22.73 13.31L13.47 22.47C13.11 22.82 12.64 23.01 12.14 23.01C11.65 23.01 11.17 22.82 10.82 22.47L1.55 13.31C1.2 12.96 1 12.49 1 12C1 11.51 1.2 11.04 1.55 10.69L10.82 1.53C11.17 1.19 11.65 0.99 12.14 0.99C12.64 0.99 13.11 1.19 13.47 1.53L22.73 10.69C23.09 11.04 23.28 11.51 23.28 12C23.28 12.49 23.09 12.96 22.73 13.31ZM37.77 4.38V10.56H44.92V4.38H47.43V19.31H44.92V12.69H37.77V19.31H35.26V4.38H37.77ZM49.48 5.67C49.48 4.92 50.11 4.52 50.72 4.52C51.38 4.52 51.99 4.92 51.99 5.67C51.99 6.42 51.38 6.84 50.72 6.84C50.11 6.84 49.48 6.42 49.48 5.67ZM51.84 8.64V19.31H49.62V8.64H51.84ZM54.94 8.64L57.66 16.99H57.69L60.41 8.64H62.76L58.93 19.31H56.42L52.59 8.64H54.94H54.94ZM70.61 16.05H72.83C72.28 18.08 70.68 19.62 67.91 19.62C64.55 19.62 62.5 17.33 62.5 13.98C62.5 10.64 64.55 8.35 67.8 8.35C71.29 8.35 73 10.75 73 14.55H64.72C64.72 16.34 65.88 17.83 67.84 17.83C69.68 17.83 70.42 16.7 70.61 16.05ZM64.72 12.92H70.78C70.78 11.27 69.6 10.08 67.8 10.08C66.01 10.08 64.72 11.27 64.72 12.92Z',
      'M12.14 9.49L9.6 12L12.14 14.51L14.68 12L12.14 9.49Z',
    ],
  },
} as const;

export type LogoProps = {
  /** `mark` is the hexagon alone, for the header. `wordmark` adds the name. */
  kind?: keyof typeof kinds;
  /** Names the logo for assistive technology. Leave it out when it sits inside a labeled link. */
  label?: string;
};

/** The Hive logo, in the color of the text around it. */
export function Logo({ kind = 'mark', label }: LogoProps): ReactElement {
  const { width, paths } = kinds[kind];

  return (
    <svg
      className={logoStyles.logo}
      viewBox={`0 0 ${width} 24`}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {paths.map(d => (
        <path key={d} d={d} fillRule="evenodd" />
      ))}
    </svg>
  );
}
