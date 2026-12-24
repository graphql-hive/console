import { style } from '@vanilla-extract/css';
import { layersStyles } from './layers.css';

export const resetStyles = {
  box: style({
    '@layer': {
      [layersStyles.reset]: {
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
