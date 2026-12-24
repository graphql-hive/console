import { style } from '@vanilla-extract/css';
import { layers } from './layers';

export const resetStyles = {
  box: style({
    '@layer': {
      [layers().reset]: {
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
  }),
};
