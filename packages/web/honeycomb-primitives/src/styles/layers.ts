import { globalLayer } from '@vanilla-extract/css';

/**
 * The names of the hc layers. Call it from a style file, wherever a rule names its layer.
 *
 * Each call declares all of the layers, in cascade order, in the style file that is being compiled.
 * A production build splits the styles into chunks that load in any order, and the layer a browser
 * meets first is the weakest. With the order at the top of every chunk, the reset stays under the
 * components whichever chunk arrives first.
 */
export const layers = () => {
  const hc = globalLayer('hc');
  return {
    hc,
    reset: globalLayer({ parent: hc }, 'reset'),
    base: globalLayer({ parent: hc }, 'base'),
    components: globalLayer({ parent: hc }, 'components'),
  };
};
