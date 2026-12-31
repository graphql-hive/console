import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../../../styles/layered';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

export const selectStyles = {
  // On the Input's field, so the two line up in a form.
  trigger: style(
    layered({
      width: '100%',
      cursor: 'pointer',
      textAlign: 'start',
      selectors: {
        '&:focus-visible': { outlineColor: vars.focus.ring },
        '&:disabled': { opacity: 0.5, cursor: 'not-allowed' },
      },
    }),
  ),

  value: style([
    resetStyles.box,
    layered({ ...typography.body, ...truncate, flex: 1, minWidth: 0, color: vars.text.primary }),
  ]),

  small: style(layered(typography.bodyDense)),

  code: {
    md: style(layered(typography.code)),
    sm: style(layered(typography.codeSmall)),
  },

  placeholder: style(layered({ color: vars.text.tertiary })),
};
