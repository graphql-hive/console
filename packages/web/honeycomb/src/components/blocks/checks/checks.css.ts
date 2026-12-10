import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = (gap: string) =>
  style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column', gap, minWidth: 0 })]);

const text = (font: keyof typeof typography, color: string) =>
  style([resetStyles.box, layered({ ...typography[font], color })]);

export const checksStyles = {
  // The Filter row over the panel.
  checks: column(vars.space[4]),

  approval: column(vars.space[1.5]),
  comment: text('voiceBodyDense', vars.text.primary),
  by: text('bodyDense', vars.text.secondary),
};
