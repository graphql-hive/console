import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

const sized = (size: string) => ({ width: size, height: size });

export const avatarStyles = {
  avatar: recipe({
    base: [
      resetStyles.box,
      layered({
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        background: vars.fill.neutral,
        boxShadow: edge(vars.border.default),
        color: vars.text.secondary,
        textTransform: 'uppercase',
        userSelect: 'none',
      }),
    ],
    variants: {
      size: {
        md: layered({ ...typography.avatar, ...sized('1.75rem') }),
        sm: layered({ ...typography.avatarSmall, ...sized('1.25rem') }),
        xs: layered({ ...typography.avatarXsmall, ...sized('1rem') }),
      },
      shape: {
        circle: layered({ borderRadius: vars.radius.full }),
        square: layered({ borderRadius: vars.radius.sm }),
      },
    },
    compoundVariants: [
      {
        variants: { shape: 'square', size: 'xs' },
        style: layered({ borderRadius: vars.radius.xs }),
      },
    ],
  }),

  button: style([
    resetStyles.box,
    layered({
      ...focusRing,
      display: 'inline-flex',
      flex: 'none',
      borderRadius: vars.radius.full,
      cursor: 'pointer',
    }),
  ]),
};
