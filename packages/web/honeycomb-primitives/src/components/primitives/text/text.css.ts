import { typography, vars } from '@graphql-hive/design-tokens';
import { styleVariants } from '@vanilla-extract/css';
import { layers } from '../../../styles/layers';

export const textStyles = {
  variant: styleVariants(typography, textStyle => ({
    '@layer': { [layers().components]: textStyle },
  })),

  tone: styleVariants(
    {
      primary: vars.text.primary,
      secondary: vars.text.secondary,
      tertiary: vars.text.tertiary,
      disabled: vars.text.disabled,
    },
    color => ({ '@layer': { [layers().components]: { color } } }),
  ),
};
