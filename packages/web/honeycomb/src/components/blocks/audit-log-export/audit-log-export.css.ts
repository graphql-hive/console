import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column' } as const;

export const auditLogExportStyles = {
  // Figma draws the panel 360px wide.
  panel: style([resetStyles.box, layered({ ...column, width: '22.5rem', maxWidth: '100%' })]),

  top: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[0.5],
      paddingBlock: `${vars.space[3.5]} ${vars.space[2.5]}`,
      paddingInline: vars.space[4],
    }),
  ]),

  title: style([
    resetStyles.box,
    layered({ ...typography.heading, color: vars.text.primary, overflowWrap: 'anywhere' }),
  ]),

  subtitle: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.tertiary }),
  ]),

  body: style([
    resetStyles.box,
    layered({
      ...column,
      gap: vars.space[4],
      paddingBlock: `${vars.space[3]} ${vars.space[4]}`,
      paddingInline: vars.space[4],
    }),
  ]),

  range: style([
    resetStyles.box,
    layered({ ...column, alignItems: 'start', gap: vars.space[1.5] }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.label, color: vars.text.primary })]),

  dates: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'start', gap: vars.space[3] }),
  ]),

  date: style([resetStyles.box, layered({ flex: 1, minWidth: 0 })]),

  hint: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.tertiary })]),

  actions: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'end',
      gap: vars.space[2],
      paddingBlock: `${vars.space[2.5]} ${vars.space[3]}`,
      paddingInline: `${vars.space[4]} ${vars.space[3]}`,
    }),
  ]),
};
