import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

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

  swatch: style([
    resetStyles.box,
    layered({ flex: 'none', width: vars.space[2.5], height: vars.space[0.5] }),
  ]),

  note: style([resetStyles.box, layered({ color: vars.text.tertiary })]),
};
