import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';

export const logo = style(
  layered({ display: 'block', flex: 'none', height: '1.5rem', fill: 'currentColor' }),
);
