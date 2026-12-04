import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const popup = style([
  reset.box,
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

export const title = style([
  reset.box,
  layered({ ...typography.voiceHeading, color: vars.text.primary }),
]);

export const body = style([
  reset.box,
  layered({ ...typography.voiceBody, color: vars.text.secondary }),
]);

export const actions = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'end',
    gap: vars.space[2],
    paddingBlockStart: vars.space[2],
  }),
]);
