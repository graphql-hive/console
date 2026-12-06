import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import { truncate } from '../styles/truncate';
import { resetStyles } from '../styles/reset.css';

const icon = layered({ display: 'flex', flex: 'none' });

export const contextButtonStyles = {
  button: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color'),
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[1],
      maxWidth: '100%',
      height: '2rem',
      paddingInline: `${vars.space[2.5]} ${vars.space[2]}`,
      borderRadius: vars.radius.md,
      cursor: 'pointer',
      userSelect: 'none',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { background: vars.bg.hover },
        // The button stays filled while the panel it opened is showing.
        '&:is([aria-expanded="true"], [data-popup-open])': { background: vars.fill.neutral },
      },
    }),
  ]),

  leadIcon: style([resetStyles.box, icon, layered({ color: vars.text.tertiary })]),
  targetIcon: style([resetStyles.box, icon, layered({ color: vars.text.secondary })]),

  project: style([
    resetStyles.box,
    layered({ ...typography.body, ...truncate, color: vars.text.secondary }),
  ]),

  separator: style([
    resetStyles.box,
    layered({ ...typography.body, flex: 'none', color: vars.text.tertiary }),
  ]),

  target: style([
    resetStyles.box,
    layered({ ...typography.bodyStrong, ...truncate, color: vars.text.primary }),
  ]),
};
