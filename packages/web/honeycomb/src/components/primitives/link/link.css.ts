import { typography, vars } from '@graphql-hive/design-tokens';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

const withIcon = layered({ display: 'inline-flex', alignItems: 'center', gap: vars.space[1] });

export const linkStyles = {
  link: recipe({
    base: [
      resetStyles.box,
      layered({
        ...focusRing,
        borderRadius: vars.radius.sm,
        color: vars.text.link,
        ...typography.link,
        cursor: 'pointer',
      }),
    ],
    variants: {
      kind: {
        internal: withIcon,
        external: withIcon,
        add: withIcon,
        inline: layered({
          textDecorationLine: 'underline',
          textDecorationColor: vars.link.underline,
          textDecorationThickness: '2px',
          textUnderlineOffset: '0.2em',
        }),
        // The caret hangs into the margin so its stroke, not its box, meets the column edge.
        back: layered({
          display: 'inline-flex',
          alignItems: 'center',
          gap: vars.space[1.5],
          marginInlineStart: '-0.21rem',
        }),
      },
    },
  }),
};
