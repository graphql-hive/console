import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = (gap: string) =>
  style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column', gap, minWidth: 0 })]);

export const coordinateUsagePanelStyles = {
  panel: column(vars.space[6]),
  header: column(vars.space[2]),

  overline: style([
    resetStyles.box,
    layered({ ...typography.overline, color: vars.text.tertiary }),
  ]),

  coordinate: style([
    resetStyles.box,
    layered({ ...typography.code, color: vars.text.primary, overflowWrap: 'anywhere' }),
  ]),

  title: style([resetStyles.box, layered({ ...typography.title, color: vars.text.primary })]),

  body: style([resetStyles.box, layered({ ...typography.bodyDense, color: vars.text.secondary })]),

  stats: style([
    resetStyles.box,
    layered({ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }),
  ]),

  clients: column(vars.space[0.5]),

  // Figma: 4px, a 6px spacer, 4px.
  operations: column(`calc(${vars.space[1]} * 2 + ${vars.space[1.5]})`),

  publishedBy: column(vars.space[2.5]),

  owner: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),

  note: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary, minWidth: 0 }),
  ]),

  metadata: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', gap: vars.space[1] }),
  ]),

  metadataItem: style([resetStyles.box, layered({ display: 'flex' })]),

  links: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[5] }),
  ]),
};
