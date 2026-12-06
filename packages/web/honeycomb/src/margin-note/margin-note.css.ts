import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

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

const note = styleVariants({
  accent: [base, layered({ boxShadow: `inset 2px 0 0 ${vars.accent.line}` })],
  neutral: [base, layered({ boxShadow: `inset 1px 0 0 ${vars.border.default}` })],
});

const title = style([
  resetStyles.box,
  layered({ ...typography.overline, color: vars.text.tertiary }),
]);

const body = style([
  resetStyles.box,
  layered({
    ...typography.voiceBodyDense,
    display: 'flex',
    flexDirection: 'column',
    alignSelf: 'stretch',
    gap: vars.space[2],
    color: vars.text.secondary,
  }),
]);

export const marginNoteStyles = { note, title, body };
