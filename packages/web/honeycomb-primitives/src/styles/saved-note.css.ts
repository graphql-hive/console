import { typography, vars } from '@graphql-hive/design-tokens';
import { keyframes, style } from '@vanilla-extract/css';
import { layered } from './layered';
import { resetStyles } from './reset.css';

const shown = keyframes({ '0%, 100%': { opacity: 0 }, '10%, 80%': { opacity: 1 } });
const slid = keyframes({
  '0%, 100%': { transform: `translateX(calc(-1 * ${vars.space[1]}))` },
  '10%, 80%': { transform: 'none' },
});

/**
 * The "Saved!" beside a control whose change was just saved. It fades in, stays for a moment, then
 * fades out. Give the element a new `key` to show it again.
 */
export const savedNote = style([
  resetStyles.box,
  layered({
    ...typography.help,
    fontStyle: 'italic',
    color: vars.text.secondary,
    whiteSpace: 'nowrap',
    animation: `${shown} 2.5s ${vars.motion.ease.authentic} forwards`,
    '@media': {
      '(prefers-reduced-motion: no-preference)': {
        animationName: `${shown}, ${slid}`,
      },
    },
  }),
]);
