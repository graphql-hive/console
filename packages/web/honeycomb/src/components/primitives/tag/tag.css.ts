import { typography, vars } from '@graphql-hive/design-tokens';
import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../../../styles/layered';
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
    },
  }),
};
