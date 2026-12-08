import { typography, vars } from '@graphql-hive/design-tokens';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const quiet = { color: vars.text.tertiary } as const;

export const blockStyles = {
  /** A block's parts without a card around them, as a column of a RowShell holds them. */
  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2], minWidth: 0 }),
  ]),

  // With the 8px between a block's parts, 14px sits under the head.
  head: style([resetStyles.box, layered({ paddingBlockEnd: vars.space[1.5] })]),

  scope: style([
    resetStyles.box,
    layered({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space[1.5] }),
  ]),

  subLine: style([resetStyles.box, layered({ ...typography.bodyDense, ...quiet })]),

  // Figma holds a block's description to 760px.
  description: style([
    resetStyles.box,
    layered({ ...typography.voiceBodyDense, ...quiet, maxWidth: '47.5rem' }),
  ]),

  // Under the content, or at the bottom of a block its grid has made taller.
  footer: style([resetStyles.box, layered({ display: 'flex', marginBlockStart: 'auto' })]),
};
