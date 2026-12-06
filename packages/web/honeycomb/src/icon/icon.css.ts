import { style } from '@vanilla-extract/css';
import { layersStyles } from '../styles/layers.css';

const icon = style({
  '@layer': {
    [layersStyles.components]: {
      display: 'inline-block',
      flex: 'none',
      fill: 'currentColor',
      verticalAlign: 'middle',
    },
  },
});

export const iconStyles = { icon };
