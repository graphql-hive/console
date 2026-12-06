import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';

const logo = style(
  layered({ display: 'block', flex: 'none', height: '1.5rem', fill: 'currentColor' }),
);

export const logoStyles = { logo };
