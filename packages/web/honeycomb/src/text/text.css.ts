import { typography, vars } from '@graphql-hive/design-tokens';
import { styleVariants } from '@vanilla-extract/css';
import { layersStyles } from '../styles/layers.css';

const variant = styleVariants(typography, textStyle => ({
  '@layer': { [layersStyles.components]: textStyle },
}));

const tone = styleVariants(
  {
    primary: vars.text.primary,
    secondary: vars.text.secondary,
    tertiary: vars.text.tertiary,
    disabled: vars.text.disabled,
  },
  color => ({ '@layer': { [layersStyles.components]: { color } } }),
);

export const textStyles = { variant, tone };
