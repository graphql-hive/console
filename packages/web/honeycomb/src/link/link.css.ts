import { vars } from '@graphql-hive/design-tokens';
import type { StyleRule } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../styles/focus';
import * as layers from '../styles/layers.css';
import * as reset from '../styles/reset.css';

const layered = (rule: StyleRule): StyleRule => ({ '@layer': { [layers.components]: rule } });

const withIcon = layered({ display: 'inline-flex', alignItems: 'center', gap: vars.space[1] });

export const link = recipe({
  base: [
    reset.box,
    layered({
      ...focusRing,
      borderRadius: vars.radius.sm,
      color: vars.text.link,
      fontFamily: vars.font.sans,
      fontSize: '0.8125rem',
      fontWeight: 500,
      lineHeight: '1.125rem',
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
        gap: '0.375rem',
        marginInlineStart: '-0.21rem',
      }),
    },
  },
});
