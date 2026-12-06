import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const message = style([
  resetStyles.box,
  layered({ display: 'flex', alignItems: 'start', gap: vars.space[2.5] }),
]);

// As tall as the body's first line, so the icon centers on it.
const icon = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    height: typography.voiceBody.lineHeight,
    color: vars.text.secondary,
    selectors: { '&[data-kind="empty"]': { color: vars.text.tertiary } },
  }),
]);

const text = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    alignItems: 'start',
    gap: vars.space[1.5],
    minWidth: 0,
  }),
]);

const body = style([
  resetStyles.box,
  layered({ ...typography.voiceBody, color: vars.text.secondary }),
]);

export const blockMessageStyles = { message, icon, text, body };
