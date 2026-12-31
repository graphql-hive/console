import { vars } from '@graphql-hive/design-tokens';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { layered } from '../../../styles/layered';
import { rowHover } from '../../../styles/list.css';
import { resetStyles } from '../../../styles/reset.css';

export const cardStyles = {
  card: recipe({
    base: [
      resetStyles.box,
      layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2] }),
    ],
    variants: {
      variant: {
        // The only surface that reaches outside its column: it hangs one step into the gutter on
        // every side, so its content still lines up with a tray or open card beside it.
        panel: layered({
          vars: { [rowHover.fill]: vars.bg.hover, [rowHover.shadow]: 'none' },
          margin: `calc(${vars.space[2]} * -1)`,
          padding: vars.space[4],
          borderRadius: vars.radius.lg,
          background: vars.bg.raised,
          boxShadow: vars.shadow.panel,
        }),
        tray: layered({
          padding: vars.space[3],
          borderRadius: vars.radius.lg,
          background: vars.bg.inset,
          boxShadow: edge(vars.border.subtle),
        }),
        open: layered({ padding: vars.space[3] }),
      },
    },
  }),
};
