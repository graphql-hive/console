import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { layered } from '../../../styles/layered';
import { resetStyles } from '../../../styles/reset.css';

export const kbdStyles = {
  kbd: recipe({
    base: [
      resetStyles.box,
      layered({
        display: 'inline-flex',
        flex: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        // The key face: a sheen at the top and a shade at the bottom over the raised surface.
        background: `linear-gradient(${vars.kbd.sheen}, transparent 50%, ${vars.kbd.shade}), ${vars.bg.raised}`,
        color: vars.text.primary,
        whiteSpace: 'nowrap',
      }),
    ],
    variants: {
      size: {
        // The outline and front lip are inset shadows listed first, not borders, so they cover the
        // shade and highlight beneath them the way an inside stroke does in Figma.
        md: layered({
          ...typography.kbd,
          height: '1.25rem',
          minWidth: '1.25rem',
          paddingInline: vars.space[1.5],
          paddingBlockEnd: '2px',
          borderRadius: vars.radius.sm,
          boxShadow: `${edge(vars.kbd.edge)}, inset 0 -3px 0 0 ${vars.kbd.edge}, ${vars.shadow.kbd}`,
        }),
        sm: layered({
          ...typography.kbdSmall,
          height: '1rem',
          minWidth: '1rem',
          paddingInline: vars.space[1],
          paddingBlockEnd: '1px',
          borderRadius: vars.radius.xs,
          boxShadow: `${edge(vars.kbd.edge)}, inset 0 -2px 0 0 ${vars.kbd.edge}, ${vars.shadow.kbdSmall}`,
        }),
      },
    },
  }),

  combo: style([
    resetStyles.box,
    layered({ display: 'inline-flex', flex: 'none', alignItems: 'center', gap: vars.space[1] }),
  ]),

  then: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),
};
