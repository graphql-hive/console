import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const column = { display: 'flex', flexDirection: 'column', minWidth: 0 } as const;

export const policyPreviewStyles = {
  summary: style([resetStyles.box, layered({ ...typography.body, color: vars.text.secondary })]),

  status: style([resetStyles.box, layered({ ...typography.body, color: vars.text.tertiary })]),

  blocks: style([resetStyles.box, layered({ ...column, gap: vars.space[6] })]),
};
