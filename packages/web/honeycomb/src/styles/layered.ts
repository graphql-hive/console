import type { StyleRule } from '@vanilla-extract/css';
import { layersStyles } from './layers.css';

/** Puts a rule in the components layer, where every component style lives. */
export const layered = (rule: StyleRule): StyleRule => ({
  '@layer': { [layersStyles.components]: rule },
});
