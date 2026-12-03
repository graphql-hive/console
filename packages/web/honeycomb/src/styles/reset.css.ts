import { style } from '@vanilla-extract/css';
import * as layers from './layers.css';

// Honeycomb can't count on a host's reset (Apiary runs without one), so every element a component
// renders starts from this, whatever tag it is.
export const box = style({
  '@layer': {
    [layers.reset]: {
      boxSizing: 'border-box',
      minWidth: 0,
      margin: 0,
      padding: 0,
      border: 0,
      background: 'none',
      color: 'inherit',
      font: 'inherit',
      letterSpacing: 'inherit',
      textAlign: 'inherit',
      textDecoration: 'none',
      listStyle: 'none',
      appearance: 'none',
    },
  },
});
