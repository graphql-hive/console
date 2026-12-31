import { vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

export const accordionPreviewStyles = {
  // A row inside dense content brings the same inline padding as the heads.
  row: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      minHeight: '1.875rem',
      paddingInline: vars.space[2],
    }),
  ]),
};
