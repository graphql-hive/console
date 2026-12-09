import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const membershipPreviewStyles = {
  // Figma's "What SCIM will set" in the Let SCIM manage dialog.
  willSet: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[3] }),
  ]),
  willSetHead: style([
    resetStyles.box,
    layered({ ...typography.overline, color: vars.text.tertiary }),
  ]),
  willSetFact: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.primary }),
  ]),
};
