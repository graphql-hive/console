import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const code = (color: string) =>
  style([resetStyles.box, layered({ ...typography.codeSmall, flex: 'none', color })]);

export const barsStyles = {
  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', minWidth: 0 }),
  ]),

  stacked: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1.5],
      paddingBlock: vars.space[2],
    }),
  ]),

  top: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),

  stackedLabel: style([
    resetStyles.box,
    layered({ ...typography.body, ...truncate, color: vars.text.primary }),
  ]),

  inlineLabel: style([
    resetStyles.box,
    layered({ ...typography.bodyStrong, ...truncate, color: vars.text.primary }),
  ]),

  link: style([
    resetStyles.box,
    layered({
      color: 'inherit',
      textDecoration: 'none',
      borderRadius: vars.radius.sm,
      selectors: {
        '&:hover': { textDecoration: 'underline' },
        '&:focus-visible': focusRing,
      },
    }),
  ]),

  detail: code(vars.text.tertiary),
  value: code(vars.text.secondary),

  sub: style([
    resetStyles.box,
    layered({ ...typography.codeSmall, ...truncate, color: vars.text.tertiary }),
  ]),

  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  inline: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      paddingBlock: vars.space[2.5],
    }),
  ]),

  leader: style([
    resetStyles.box,
    layered({ flex: 1, minWidth: vars.space[4], height: '1px', background: vars.border.strong }),
  ]),

  inlineValue: style([
    resetStyles.box,
    layered({
      ...typography.codeSmall,
      flex: 'none',
      width: '3.5rem',
      color: vars.text.secondary,
      textAlign: 'end',
    }),
  ]),

  mutedLabel: style(layered({ color: vars.text.secondary })),
  mutedFill: style(layered({ background: vars.text.tertiary })),

  fullBar: style(layered({ width: '100%' })),
  shortBar: style(layered({ flex: 'none', width: '5rem' })),
};
