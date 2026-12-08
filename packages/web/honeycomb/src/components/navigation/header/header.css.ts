import { vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const headerStyles = {
  header: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      height: '3.5rem',
      paddingInline: `${vars.space[7]} ${vars.space[10]}`,
      background: vars.bg.canvas,
      boxShadow: `inset 0 -1px 0 0 ${vars.border.subtle}`,
    }),
  ]),

  home: style([
    resetStyles.box,
    layered({
      ...focusRing,
      display: 'flex',
      flex: 'none',
      borderRadius: vars.radius.xs,
      color: vars.text.primary,
    }),
  ]),

  context: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[0.5] }),
  ]),

  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  // The search gives way first when the bar runs out of room; the names truncate only after it.
  search: style([
    resetStyles.box,
    layered({ display: 'flex', flex: '0 1000 22.5rem', minWidth: '12rem' }),
  ]),
};
