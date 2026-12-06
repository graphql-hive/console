import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { edge } from '../styles/edge';
import { layered } from '../styles/layered';
import * as reset from '../styles/reset.css';

export const root = style([
  reset.box,
  layered({
    width: '100%',
    selectors: {
      '&[data-disabled]': { opacity: 0.5 },
    },
  }),
]);

export const control = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    height: '1.25rem',
    cursor: 'pointer',
    touchAction: 'none',
    userSelect: 'none',
    selectors: {
      '&[data-disabled]': { cursor: 'not-allowed' },
    },
  }),
]);

export const track = style([
  reset.box,
  layered({
    position: 'relative',
    width: '100%',
    height: '0.25rem',
    borderRadius: vars.radius.full,
    background: vars.bg.track,
  }),
]);

export const range = style([
  reset.box,
  layered({ borderRadius: vars.radius.full, background: vars.accent.line }),
]);

export const thumb = style([
  reset.box,
  layered({
    width: '1rem',
    height: '1rem',
    borderRadius: vars.radius.full,
    background: vars.bg.surface,
    boxShadow: edge(vars.border.control),
    outline: '2px solid transparent',
    outlineOffset: '2px',
    selectors: {
      // Focus lands on the input inside the thumb.
      '&:has(:focus-visible)': { outlineColor: vars.focus.ring },
    },
  }),
]);
