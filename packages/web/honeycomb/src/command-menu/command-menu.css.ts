import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

/** The dim behind the menu: bg/scrim with a 4px blur, as Figma's Scrim. */
export const scrim = style([
  reset.box,
  layered({
    ...transition('opacity'),
    position: 'fixed',
    inset: 0,
    background: vars.bg.scrim,
    backdropFilter: 'blur(4px)',
    selectors: {
      '&[data-starting-style], &[data-ending-style]': { opacity: 0 },
    },
  }),
]);

export const popup = style([
  reset.box,
  layered({
    position: 'fixed',
    top: '7.5rem',
    left: '50%',
    translate: '-50% 0',
    display: 'flex',
    flexDirection: 'column',
    width: `min(47.5rem, calc(100vw - 2 * ${vars.space[4]}))`,
    maxWidth: 'none',
    maxHeight: `calc(100dvh - 7.5rem - ${vars.space[4]})`,
    transformOrigin: 'top center',
  }),
]);

export const search = style([
  reset.box,
  layered({
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[2.5],
    paddingBlock: vars.space[3.5],
    paddingInline: vars.space[4],
    borderBottom: `1px solid ${vars.border.subtle}`,
    color: vars.text.tertiary,
    cursor: 'text',
  }),
]);

export const input = style([
  reset.box,
  layered({
    ...typography.bodyLarge,
    flex: 1,
    minWidth: 0,
    outline: 0,
    color: vars.text.primary,
    caretColor: vars.accent.line,
    selectors: {
      '&::placeholder': { color: vars.text.tertiary },
    },
  }),
]);

export const tabs = style([
  reset.box,
  layered({
    display: 'flex',
    flex: 'none',
    paddingBlock: vars.space[2],
    paddingInline: vars.space[3],
    borderBottom: `1px solid ${vars.border.subtle}`,
  }),
]);

export const results = style([
  reset.box,
  layered({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    minHeight: 0,
    maxHeight: '26.5rem',
    paddingBlock: `${vars.space[1]} ${vars.space[2]}`,
    paddingInline: vars.space[2],
    overflowY: 'auto',
  }),
]);

export const group = style([
  reset.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
]);

export const copied = style([
  reset.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
]);
