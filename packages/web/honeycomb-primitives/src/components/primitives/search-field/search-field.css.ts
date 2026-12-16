import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { targetArea } from '../../../styles/target';
import { resetStyles } from '../../../styles/reset.css';

export const searchFieldStyles = {
  field: recipe({
    base: [
      resetStyles.box,
      layered({
        ...typography.body,
        ...transition('box-shadow'),
        display: 'flex',
        alignItems: 'center',
        gap: vars.space[2],
        height: '2rem',
        paddingInline: vars.space[2.5],
        borderRadius: vars.radius.md,
        color: vars.text.tertiary,
        cursor: 'text',
        selectors: { '&:has(input:disabled)': { cursor: 'default' } },
      }),
    ],
    variants: {
      variant: {
        plain: {},
        inset: layered({
          background: vars.bg.inset,
          selectors: { '&:focus-within': { boxShadow: edge(vars.border.control) } },
        }),
        raised: layered({
          ...typography.bodyDense,
          paddingInline: `${vars.space[2.5]} ${vars.space[2]}`,
          background: vars.bg.surface,
          boxShadow: vars.shadow.lift,
          selectors: {
            '&:focus-within': { boxShadow: `${edge(vars.border.control)}, ${vars.shadow.lift}` },
          },
        }),
        bar: layered({
          height: '2.75rem',
          paddingInline: vars.space[4],
          borderRadius: 0,
          boxShadow: `inset 0 -1px 0 ${vars.border.default}`,
        }),
      },
    },
  }),

  input: style([
    resetStyles.box,
    layered({
      flex: 1,
      minWidth: 0,
      outline: 0,
      color: vars.text.primary,
      textOverflow: 'ellipsis',
      selectors: {
        '&::placeholder': { color: vars.text.tertiary },
      },
    }),
  ]),

  count: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, flex: 'none', whiteSpace: 'nowrap' }),
  ]),

  clear: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...targetArea,
      ...transition('color'),
      display: 'flex',
      flex: 'none',
      borderRadius: vars.radius.xs,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        ...targetArea.selectors,
        '&:hover': { color: vars.text.primary },
      },
    }),
  ]),
};
