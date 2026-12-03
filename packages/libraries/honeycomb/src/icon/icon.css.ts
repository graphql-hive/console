import { style } from '@vanilla-extract/css';
import * as layers from '../styles/layers.css';

export const icon = style({
  '@layer': {
    [layers.components]: {
      display: 'inline-block',
      flex: 'none',
      fill: 'currentColor',
      verticalAlign: 'middle',
    },
  },
});
