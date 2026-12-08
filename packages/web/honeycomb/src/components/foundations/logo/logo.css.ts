import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { style } from '@vanilla-extract/css';

export const logoStyles = {
  logo: style(layered({ display: 'block', flex: 'none', height: '1.5rem', fill: 'currentColor' })),
};
