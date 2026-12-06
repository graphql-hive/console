import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const popup = style([
  resetStyles.box,
  layered({
    position: 'fixed',
    top: '50%',
    left: '50%',
    translate: '-50% -50%',
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    width: `min(26.25rem, calc(100vw - 2 * ${vars.space[4]}))`,
    maxHeight: `calc(100dvh - 2 * ${vars.space[4]})`,
    overflowY: 'auto',
    transformOrigin: 'center',
  }),
]);

const title = style([
  resetStyles.box,
  layered({ ...typography.voiceHeading, color: vars.text.primary }),
]);

const body = style([
  resetStyles.box,
  layered({ ...typography.voiceBody, color: vars.text.secondary }),
]);

const actions = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'end',
    gap: vars.space[2],
    paddingBlockStart: vars.space[2],
  }),
]);

export const dialogStyles = { popup, title, body, actions };
