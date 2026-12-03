import { globalLayer } from '@vanilla-extract/css';

// Global names, in this order, so a host can place `hc` among its own layers. Unlayered host CSS
// still wins over all of it, which is what lets a consumer restyle a component.
export const hc = globalLayer('hc');
export const reset = globalLayer({ parent: hc }, 'reset');
export const base = globalLayer({ parent: hc }, 'base');
export const components = globalLayer({ parent: hc }, 'components');
