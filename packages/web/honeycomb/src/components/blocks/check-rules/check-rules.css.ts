import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const text = (font: keyof typeof typography, color: string) =>
  style([resetStyles.box, layered({ ...typography[font], color })]);

export const checkRulesStyles = {
  groupLabel: text('label', vars.text.secondary),
  error: text('help', vars.status.danger),
  narrow: style([resetStyles.box, layered({ width: '7.5rem' })]),
  medium: style([resetStyles.box, layered({ width: '9.375rem' })]),
  wide: style([resetStyles.box, layered({ width: '18.75rem', maxWidth: '100%' })]),
  types: style([
    resetStyles.box,
    layered({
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
  status: text('body', vars.text.tertiary),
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
