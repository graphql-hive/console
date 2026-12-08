import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

// Figma draws every kind 300px wide.
const width = '18.75rem';

export const filterPanelStyles = {
  panel: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', width, maxWidth: '100%' }),
  ]),

  scroll: style(layered({ maxHeight: '20rem' })),

  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      padding: vars.space[2],
      outline: 0,
    }),
  ]),

  note: style([
    resetStyles.box,
    layered({
      ...typography.label,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      color: vars.text.tertiary,
    }),
  ]),

  range: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[4],
      width,
      maxWidth: '100%',
      paddingBlock: `${vars.space[3.5]} ${vars.space[4]}`,
      paddingInline: vars.space[4],
    }),
  ]),

  bounds: style([
    resetStyles.box,
    layered({
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: vars.space[3],
    }),
  ]),

  entry: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minHeight: vars.space[8],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.md,
      selectors: { '&:hover': { background: vars.bg.hover } },
    }),
  ]),

  entryText: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, ...truncate, flex: 1, color: vars.text.primary }),
  ]),

  footer: style([resetStyles.box, layered({ display: 'flex', paddingBlockStart: vars.space[1] })]),
};
