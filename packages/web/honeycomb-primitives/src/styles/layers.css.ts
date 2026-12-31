import { globalLayer } from '@vanilla-extract/css';

// The order here is the cascade order.
const hc = globalLayer('hc');

export const layersStyles = {
  hc,
  reset: globalLayer({ parent: hc }, 'reset'),
  base: globalLayer({ parent: hc }, 'base'),
  components: globalLayer({ parent: hc }, 'components'),
};
