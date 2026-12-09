import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

export const runSheetStyles = {
  root: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[4],
      minWidth: 0,
      // Figma draws 16 under the description; the Sheet's own gap is 12.
      marginBlockStart: vars.space[1],
    }),
  ]),

  bar: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3] }),
  ]),

  endpoint: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      ...truncate,
      flex: 1,
      minWidth: 0,
      color: vars.text.primary,
    }),
  ]),
};
