import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { edge } from '../styles/edge';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';

const lead = [resetStyles.box, layered({ display: 'flex', flex: 'none' })];

export const attentionListStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0, listStyle: 'none' }),
  ]),

  item: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  row: style([
    resetStyles.box,
    layered({
      ...focusRing,
      position: 'relative',
      isolation: 'isolate',
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minWidth: 0,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.md,
      color: vars.text.primary,
      textDecorationLine: 'none',
      selectors: {
        ...focusRing.selectors,
        // A link row lifts on hover, and the lift hangs past the row into the block's padding.
        '&:is(a)::before': {
          ...transition('opacity'),
          content: '',
          position: 'absolute',
          zIndex: -1,
          insetBlock: 0,
          insetInline: `calc(-1 * ${vars.space[2]})`,
          borderRadius: vars.radius.md,
          background: vars.bg.raised,
          boxShadow: `${edge(vars.border.subtle)}, ${vars.shadow.lift}`,
          opacity: 0,
        },
        '&:is(a):hover::before': { opacity: 1 },
      },
    }),
  ]),

  lead: styleVariants({
    danger: [...lead, layered({ color: vars.status.danger })],
    warning: [...lead, layered({ color: vars.status.warning })],
  }),

  footnote: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      paddingBlockStart: vars.space[2],
      color: vars.text.tertiary,
    }),
  ]),
};
