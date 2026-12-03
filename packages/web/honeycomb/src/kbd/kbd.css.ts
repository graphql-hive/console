import { typography, vars } from '@graphql-hive/design-tokens';
import { recipe } from '@vanilla-extract/recipes';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const kbd = recipe({
  base: [
    reset.box,
    layered({
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      // The key face: a sheen at the top and a shade at the bottom over the raised surface.
      background: `linear-gradient(${vars.kbd.sheen}, transparent 50%, ${vars.kbd.shade}), ${vars.bg.raised}`,
      borderStyle: 'solid',
      borderColor: vars.kbd.edge,
      borderWidth: '1px',
      color: vars.text.primary,
      whiteSpace: 'nowrap',
    }),
  ],
  variants: {
    size: {
      // The thicker bottom border is the key's front lip; the bottom padding lifts the legend off it.
      md: layered({
        ...typography.kbd,
        height: '1.25rem',
        minWidth: '1.25rem',
        paddingInline: vars.space[1.5],
        paddingBlockEnd: '2px',
        borderBottomWidth: '3px',
        borderRadius: vars.radius.sm,
        boxShadow: vars.shadow.kbd,
      }),
      sm: layered({
        ...typography.kbdSmall,
        height: '1rem',
        minWidth: '1rem',
        paddingInline: vars.space[1],
        paddingBlockEnd: '1px',
        borderBottomWidth: '2px',
        borderRadius: vars.radius.xs,
        boxShadow: vars.shadow.kbdSmall,
      }),
    },
  },
});
