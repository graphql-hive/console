import type { StyleRule } from '@vanilla-extract/css';
import * as layers from './layers.css';

/** Puts a rule in the components layer, where every component style lives. */
export const layered = (rule: StyleRule): StyleRule => ({
  '@layer': { [layers.components]: rule },
});
