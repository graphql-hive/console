import { globalLayer } from '@vanilla-extract/css';

// The order here is the cascade order.
export const hc = globalLayer('hc');
export const reset = globalLayer({ parent: hc }, 'reset');
export const base = globalLayer({ parent: hc }, 'base');
export const components = globalLayer({ parent: hc }, 'components');
