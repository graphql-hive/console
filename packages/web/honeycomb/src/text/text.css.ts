import { typography, vars } from '@graphql-hive/design-tokens';
import { styleVariants } from '@vanilla-extract/css';
import { layersStyles } from '../styles/layers.css';

export const variant = styleVariants(typography, textStyle => ({
  '@layer': { [layersStyles.components]: textStyle },
}));

export const tone = styleVariants(
  {
    primary: vars.text.primary,
    secondary: vars.text.secondary,
    tertiary: vars.text.tertiary,
    disabled: vars.text.disabled,
  },
  color => ({ '@layer': { [layersStyles.components]: { color } } }),
);
