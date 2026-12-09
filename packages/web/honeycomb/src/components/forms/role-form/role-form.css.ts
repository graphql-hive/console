import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const roleFormStyles = {
  // A step taller than the sheet scrolls between the steps and the buttons.
  scroll: style(layered({ flex: 1 })),

  // One step's fields. It takes the focus when a step has nothing to fill in.
  step: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], outline: 0 }),
  ]),

  // Why a permission is off, on its own line under what it does.
  reason: style([resetStyles.box, layered({ display: 'block' })]),
};
