import { vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { edge } from '../styles/edge';
import { layered } from '../styles/layered';
import { resetStyles } from '../styles/reset.css';

const root = style([
  resetStyles.box,
  layered({
    width: '100%',
    selectors: {
      '&[data-disabled]': { opacity: 0.5 },
    },
  }),
]);

const control = style([
  resetStyles.box,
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

const track = style([
  resetStyles.box,
  layered({
    position: 'relative',
    width: '100%',
    height: '0.25rem',
    borderRadius: vars.radius.full,
    background: vars.bg.track,
  }),
]);

const range = style([
  resetStyles.box,
  layered({ borderRadius: vars.radius.full, background: vars.accent.line }),
]);

const thumb = style([
  resetStyles.box,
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

export const sliderStyles = { root, control, track, range, thumb };
