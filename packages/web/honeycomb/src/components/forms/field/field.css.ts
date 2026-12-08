import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const fieldStyles = {
  field: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5] }),
  ]),

  label: style([resetStyles.box, layered({ ...typography.label, color: vars.text.secondary })]),

  help: style([resetStyles.box, layered({ ...typography.help, color: vars.text.tertiary })]),
  error: style([resetStyles.box, layered({ ...typography.help, color: vars.status.danger })]),
};
