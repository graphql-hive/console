import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { editOpacity } from '../section-head/section-head.css';
import { resetStyles } from '../styles/reset.css';

const quiet = { color: vars.text.tertiary } as const;

export const blockStyles = {
  /** Shows the pencil of the head only while the block is hovered, holds the focus or has its menu open. */
  reveal: style(
    layered({
      vars: { [editOpacity]: '0' },
      selectors: {
        '&:hover, &:focus-within, &:has([aria-expanded="true"])': { vars: { [editOpacity]: '1' } },
      },
      '@media': { '(hover: none)': { vars: { [editOpacity]: '1' } } },
    }),
  ),

  /** A block's parts without a card around them, as a column of a RowShell holds them. */
  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2.5], minWidth: 0 }),
  ]),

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

  footer: style([resetStyles.box, layered({ display: 'flex' })]),
};
