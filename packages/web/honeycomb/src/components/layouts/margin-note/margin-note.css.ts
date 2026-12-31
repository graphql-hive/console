import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style, styleVariants } from '@vanilla-extract/css';

const base = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
    paddingInlineStart: vars.space[4],
  }),
]);

export const marginNoteStyles = {
  note: styleVariants({
    accent: [base, layered({ boxShadow: `inset 2px 0 0 ${vars.accent.line}` })],
    neutral: [base, layered({ boxShadow: `inset 1px 0 0 ${vars.border.default}` })],
  }),

  title: style([resetStyles.box, layered({ ...typography.overline, color: vars.text.tertiary })]),

  body: style([
    resetStyles.box,
    layered({
      ...typography.voiceBodyDense,
      display: 'flex',
      flexDirection: 'column',
      alignSelf: 'stretch',
      gap: vars.space[2],
      color: vars.text.secondary,
    }),
  ]),
};
