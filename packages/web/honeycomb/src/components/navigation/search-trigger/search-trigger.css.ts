import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { truncate } from '../../../styles/truncate';
import { resetStyles } from '../../../styles/reset.css';

export const searchTriggerStyles = {
  trigger: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('box-shadow'),
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      width: '100%',
      height: '2rem',
      paddingInline: `${vars.space[2.5]} ${vars.space[2]}`,
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
      color: vars.text.tertiary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:is([aria-expanded="true"], [data-popup-open])': {
          boxShadow: `${edge(vars.border.control)}, ${vars.shadow.lift}`,
        },
      },
    }),
  ]),

  label: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      flex: 1,
      ...truncate,
      textAlign: 'start',
    }),
  ]),
};
