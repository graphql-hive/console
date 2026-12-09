import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const auditLogPreviewStyles = {
  // Figma's Log: the controls sit with the block they filter, not in the page's bar.
  log: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[4], minWidth: 0 }),
  ]),
};
