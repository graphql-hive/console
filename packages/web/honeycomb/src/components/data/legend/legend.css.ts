import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const row = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: vars.space[4],
} as const;

export const legendStyles = {
  legend: style([
    resetStyles.box,
    layered({ ...typography.help, ...row, paddingBlockStart: vars.space[3] }),
  ]),

  items: style([resetStyles.box, layered(row)]),

  item: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      color: vars.text.secondary,
    }),
  ]),

  swatch: styleVariants({ line: 1, dashed: 0.5, band: 0.35 }, opacity => [
    resetStyles.box,
    layered({ flex: 'none', width: vars.space[2.5], height: vars.space[0.5], opacity }),
  ]),

  note: style([resetStyles.box, layered({ color: vars.text.tertiary })]),
};
