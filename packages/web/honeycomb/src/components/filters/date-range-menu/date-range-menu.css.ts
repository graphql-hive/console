import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

// Figma draws each side 260px wide.
const side = '16.25rem';

export const dateRangeMenuStyles = {
  panel: style([resetStyles.box, layered({ display: 'flex', alignItems: 'stretch' })]),

  custom: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      flexDirection: 'column',
      gap: vars.space[3],
      width: side,
      padding: vars.space[4],
    }),
  ]),

  title: style([resetStyles.box, layered({ ...typography.label, color: vars.text.secondary })]),

  note: style([resetStyles.box, layered({ ...typography.label, color: vars.text.tertiary })]),

  ranges: style([
    resetStyles.box,
    layered({ flex: 'none', width: side, borderInlineStart: `1px solid ${vars.border.default}` }),
  ]),
};
