import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { targetArea } from '../../../styles/target';
import { resetStyles } from '../../../styles/reset.css';

const tone = (background: string, color: string) => layered({ background, color });

export const tagStyles = {
  tag: recipe({
    base: [
      resetStyles.box,
      layered({
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        gap: vars.space[1],
        height: '1.375rem',
        paddingInline: vars.space[2],
        borderRadius: vars.radius.sm,
        whiteSpace: 'nowrap',
      }),
    ],
    variants: {
      tone: {
        neutral: tone(vars.fill.neutral, vars.text.secondary),
        accent: tone(vars.fill.accentSoft, vars.on.accentSoft),
        borage: tone(vars.meadow.borageTint, vars.meadow.borageText),
        heather: tone(vars.meadow.heatherTint, vars.meadow.heatherText),
      },
      mono: {
        true: layered(typography.codeSmall),
        false: layered(typography.tag),
      },
      removable: {
        // The x is 16px around a 12px icon, so the gap and the end padding give up 2px each.
        true: layered({
          gap: vars.space[0.5],
          paddingInlineEnd: vars.space[1],
          boxShadow: edge(vars.border.default),
        }),
        false: {},
      },
    },
    compoundVariants: [
      {
        variants: { tone: 'neutral', removable: true },
        style: layered({ color: vars.text.primary }),
      },
    ],
  }),

  // Figma draws the x at rest only. The hover color and the focus ring stand in until it draws them.
  remove: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...targetArea,
      ...transition('color'),
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      width: '1rem',
      height: '1rem',
      padding: 0,
      border: 0,
      borderRadius: vars.radius.xs,
      background: 'none',
      color: vars.text.secondary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        ...targetArea.selectors,
        '&:hover': { color: vars.text.primary },
      },
    }),
  ]),
};
