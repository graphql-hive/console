import { globalLayer } from '@vanilla-extract/css';

// The order here is the cascade order.
const hc = globalLayer('hc');
const reset = globalLayer({ parent: hc }, 'reset');
const base = globalLayer({ parent: hc }, 'base');
const components = globalLayer({ parent: hc }, 'components');

export const layersStyles = { hc, reset, base, components };
