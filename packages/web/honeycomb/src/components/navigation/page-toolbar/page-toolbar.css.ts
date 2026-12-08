import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { steadyTransition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const pageToolbarStyles = {
  toolbar: style([
    resetStyles.box,
    layered({
      display: 'inline-flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[0.5],
      padding: vars.space[0.5],
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
    }),
  ]),

  // One set of actions. Off, it closes to nothing and gives back the gap before it. It can take
  // the focus the moment it comes back on, and stays in sight until it has closed.
  group: style([
    resetStyles.box,
    layered({
      ...steadyTransition('grid-template-columns', 'opacity', 'margin'),
      display: 'inline-grid',
      gridTemplateColumns: '1fr',
      selectors: {
        '&[data-off]': {
          ...steadyTransition('grid-template-columns', 'opacity', 'margin', 'visibility'),
          gridTemplateColumns: '0fr',
          marginInlineStart: `calc(${vars.space[0.5]} * -1)`,
          opacity: 0,
          visibility: 'hidden',
        },
      },
    }),
  ]),

  // Clipped while its group closes, with room kept around the buttons for their focus rings.
  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[0.5],
      minWidth: 0,
      margin: `calc(${vars.space[1]} * -1)`,
      padding: vars.space[1],
      overflow: 'clip',
    }),
  ]),

  separator: style([
    resetStyles.box,
    layered({
      flex: 'none',
      width: '1px',
      height: '1rem',
      marginInline: vars.space[1],
      background: vars.border.subtle,
    }),
  ]),
};
