import { vars } from '@graphql-hive/design-tokens';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { style } from '@vanilla-extract/css';

export const typePagePreviewStyles = {
  /** The width of Page / Rail's content column. */
  content: style({ width: '61.25rem', maxWidth: '100%', margin: vars.space[6] }),
  /** The width of the SDL view's tray. */
  column: style({ width: '23.75rem', maxWidth: '100%', margin: vars.space[6] }),
  card: style([floatingStyles.floating({ kind: 'panel' }), { margin: vars.space[6] }]),
};
