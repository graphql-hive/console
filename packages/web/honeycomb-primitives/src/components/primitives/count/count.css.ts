import { typography, vars } from '@graphql-hive/design-tokens';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

export const countStyles = {
  count: recipe({
    base: [
      resetStyles.box,
      layered({
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      }),
    ],
    variants: {
      tone: {
        accent: layered({
          ...typography.count,
          height: '1rem',
          paddingInline: vars.space[1.5],
          borderRadius: vars.radius.full,
          background: vars.fill.accentSoft,
          color: vars.on.accentSoft,
        }),
        neutral: layered({
          ...typography.kbdSmall,
          height: '1.125rem',
          minWidth: '1.125rem',
          paddingInline: vars.space[1],
          borderRadius: vars.radius.xs,
          background: vars.bg.raised,
          boxShadow: edge(vars.border.default),
          color: vars.text.secondary,
        }),
      },
    },
  }),
};
