import { style } from '@vanilla-extract/css';
import { layers } from '../../../styles/layers';

export const iconStyles = {
  icon: style({
    '@layer': {
      [layers().components]: {
        display: 'inline-block',
        flex: 'none',
        fill: 'currentColor',
        verticalAlign: 'middle',
      },
    },
  }),
};
