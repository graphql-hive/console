import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const baseSchemaEditorStyles = {
  root: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3], minWidth: 0 }),
  ]),
  save: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[3], minHeight: '1.75rem' }),
  ]),
  status: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),
};
