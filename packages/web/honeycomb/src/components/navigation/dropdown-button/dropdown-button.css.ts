import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { popupOpen } from '@graphql-hive/honeycomb-primitives/styles/popup-open';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

const hover = '&:hover:not([data-disabled])';
// The button keeps its hover fill and takes an edge while the menu it opened is showing.
const open = `&${popupOpen}`;

export const dropdownButtonStyles = {
  button: recipe({
    base: [
      resetStyles.box,
      layered({
        ...focusRing,
        ...transition('background-color', 'box-shadow'),
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        maxWidth: '100%',
        borderRadius: vars.radius.md,
        color: vars.text.primary,
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        userSelect: 'none',
        selectors: {
          ...focusRing.selectors,
          '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
        },
      }),
    ],
    variants: {
      variant: {
        raised: layered({
          background: vars.bg.surface,
          boxShadow: vars.shadow.lift,
          selectors: {
            [hover]: { background: vars.bg.hover },
            [open]: {
              background: vars.bg.hover,
              boxShadow: `${edge(vars.border.strong)}, ${vars.shadow.lift}`,
            },
          },
        }),
        inset: layered({
          background: vars.bg.inset,
          selectors: {
            [hover]: { background: vars.bg.pressed },
            [open]: { background: vars.bg.pressed, boxShadow: edge(vars.border.strong) },
          },
        }),
      },
      size: {
        md: layered({
          ...typography.control,
          gap: vars.space[2],
          height: '2.125rem',
          paddingInline: vars.space[3],
        }),
        sm: layered({
          ...typography.controlSmall,
          gap: vars.space[1.5],
          height: '1.75rem',
          paddingInline: vars.space[2.5],
        }),
      },
    },
  }),

  icon: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),

  label: style([
    resetStyles.box,
    layered({ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }),
  ]),

  caret: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.tertiary }),
  ]),
};
