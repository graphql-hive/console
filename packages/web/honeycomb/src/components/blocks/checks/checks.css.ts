import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const text = (font: keyof typeof typography, color: string) =>
  style([resetStyles.box, layered({ ...typography[font], color })]);

export const checksStyles = {
  comment: text('voiceBodyDense', vars.text.primary),
  by: text('bodyDense', vars.text.secondary),
};
