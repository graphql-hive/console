import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = (gap: string) =>
  style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column', gap, minWidth: 0 })]);

const row = (gap: string, align = 'center') =>
  style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: align, gap, minWidth: 0 }),
  ]);

const text = (font: keyof typeof typography, color: string) =>
  style([resetStyles.box, layered({ ...typography[font], color })]);

export const checkRulesStyles = {
  breaking: column(vars.space[5]),
  dangerous: column(vars.space[4]),

  fields: row(vars.space[4], 'flex-start'),
  group: column(vars.space[1.5]),
  groupWide: column(vars.space[2]),
  groupLabel: text('label', vars.text.secondary),
  error: text('help', vars.status.danger),
  narrow: style([resetStyles.box, layered({ width: '7.5rem' })]),
  medium: style([resetStyles.box, layered({ width: '9.375rem' })]),
  wide: style([resetStyles.box, layered({ width: '18.75rem', maxWidth: '100%' })]),

  boxes: row(vars.space[5]),
  box: style([
    resetStyles.box,
    layered({
      ...typography.body,
      display: 'inline-flex',
      alignItems: 'center',
      gap: vars.space[2],
      color: vars.text.primary,
      cursor: 'pointer',
      selectors: { '&[data-disabled]': { cursor: 'default', color: vars.text.secondary } },
    }),
  ]),
  types: style([
    resetStyles.box,
    layered({
      listStyle: 'none',
      columnCount: 2,
      columnGap: vars.space[6],
      maxWidth: '36rem',
    }),
  ]),
  type: style([
    resetStyles.box,
    layered({ breakInside: 'avoid', paddingBlockEnd: vars.space[3], lineHeight: 0 }),
  ]),
  typeName: text('codeSmall', vars.text.primary),

  save: row(vars.space[3]),
  status: text('body', vars.text.tertiary),

  composition: column(vars.space[1]),
  compositionRow: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      minHeight: vars.space[7],
    }),
  ]),
  compositionLabel: style([text('body', vars.text.secondary), layered({ flex: 1, minWidth: 0 })]),
  compositionVersion: text('codeSmall', vars.text.tertiary),
  compositionText: text('body', vars.text.primary),
};
