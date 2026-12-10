import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const row = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'baseline', gap: vars.space[2] }),
]);

/** The insides of Figma's margin notes on Target overview. They are drawn in place, not components. */
export const targetOverviewStyles = {
  rows: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], listStyle: 'none' }),
  ]),

  row,

  wideRow: style([row, layered({ gap: vars.space[2.5] })]),

  name: style([resetStyles.box, layered({ ...typography.codeSmall, color: vars.text.primary })]),

  value: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),

  when: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      flex: 'none',
      width: '4.25rem',
      color: vars.text.tertiary,
    }),
  ]),

  what: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),

  endpoint: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      paddingBlock: vars.space[2],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.sm,
      background: vars.bg.inset,
      color: vars.text.secondary,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
    }),
  ]),
};
