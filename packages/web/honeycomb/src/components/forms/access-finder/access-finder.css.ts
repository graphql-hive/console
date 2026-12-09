import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const accessFinderStyles = {
  // 340 wide in Figma, less the popover's 8px of padding on each side.
  finder: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      width: '20.25rem',
      maxWidth: '100%',
    }),
  ]),

  // Figma draws the crumb at rest only. The hover color and the focus ring stand in until it draws them.
  crumb: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...typography.bodyDense,
      ...transition('color'),
      display: 'flex',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: vars.space[1.5],
      maxWidth: '100%',
      marginBlock: `${vars.space[2]} ${vars.space[0.5]}`,
      padding: 0,
      paddingInline: `${vars.space[2]} ${vars.space[1.5]}`,
      border: 0,
      borderRadius: vars.radius.sm,
      background: 'none',
      color: vars.text.secondary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { color: vars.text.primary },
      },
    }),
  ]),

  crumbText: style([resetStyles.box, layered(truncate)]),

  list: style([resetStyles.box, layered({ height: '16rem' })]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      paddingBlock: `${vars.space[2]} ${vars.space[0.5]}`,
      paddingInlineStart: vars.space[1],
    }),
  ]),
};
