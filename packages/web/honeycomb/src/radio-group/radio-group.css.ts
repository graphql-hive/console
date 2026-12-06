import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

export const group = recipe({
  base: [reset.box, layered({ display: 'flex', minWidth: 0 })],
  variants: {
    kind: {
      radio: layered({ gap: vars.space[3] }),
      card: layered({ gap: vars.space[3] }),
    },
    direction: {
      column: layered({ flexDirection: 'column', alignItems: 'flex-start' }),
      row: layered({ flexDirection: 'row', flexWrap: 'wrap', columnGap: vars.space[4] }),
    },
  },
  compoundVariants: [
    {
      variants: { kind: 'card', direction: 'column' },
      style: layered({ alignItems: 'stretch' }),
    },
    {
      variants: { kind: 'card', direction: 'row' },
      style: layered({ flexWrap: 'nowrap', alignItems: 'stretch', columnGap: vars.space[3] }),
    },
  ],
});

export const card = style([
  reset.box,
  layered({
    ...transition('box-shadow', 'background-color'),
    display: 'flex',
    flex: '1 1 0',
    flexDirection: 'column',
    gap: vars.space[3],
    minWidth: 0,
    padding: vars.space[4],
    borderRadius: vars.radius.lg,
    background: vars.bg.raised,
    boxShadow: `inset 0 0 0 1px ${vars.border.subtle}, ${vars.shadow.card}`,
    cursor: 'pointer',
    outline: '2px solid transparent',
    outlineOffset: '2px',
    selectors: {
      '&:has(:focus-visible)': { outlineColor: vars.focus.ring },
      '&:has([data-checked])': {
        boxShadow: `inset 0 0 0 2px ${vars.accent.selectedEdge}, ${vars.shadow.card}`,
      },
      '&:has([data-disabled])': {
        background: vars.bg.inset,
        boxShadow: `inset 0 0 0 1px ${vars.border.subtle}`,
        cursor: 'not-allowed',
      },
    },
  }),
]);

export const radio = style([
  reset.box,
  layered({
    ...focusRing,
    ...transition('background-color', 'box-shadow'),
    display: 'inline-flex',
    flex: 'none',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1rem',
    height: '1rem',
    borderRadius: vars.radius.full,
    background: vars.bg.surface,
    boxShadow: `inset 0 0 0 1px ${vars.border.control}`,
    cursor: 'pointer',
    selectors: {
      ...focusRing.selectors,
      '&[data-checked]': {
        background: vars.fill.primary,
        boxShadow: `inset 0 0 0 1px ${vars.fill.primaryEdge}`,
      },
      '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
      // In a card the ring goes around the card.
      [`${card} &:focus-visible`]: { outlineColor: 'transparent' },
    },
  }),
]);

export const dot = style([
  reset.box,
  layered({
    ...transition('transform', 'opacity'),
    width: '0.375rem',
    height: '0.375rem',
    borderRadius: vars.radius.full,
    background: vars.on.primary,
    opacity: 0,
    transform: 'scale(0.5)',
    selectors: {
      '&[data-checked]': { opacity: 1, transform: 'none' },
    },
  }),
]);

export const option = style([
  reset.box,
  layered({
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[2],
    cursor: 'pointer',
    selectors: {
      '&:has([data-disabled])': { cursor: 'not-allowed' },
    },
  }),
]);

export const label = style([
  reset.box,
  layered({
    ...typography.body,
    color: vars.text.primary,
    selectors: {
      [`${option}:has([data-disabled]) &`]: { color: vars.text.disabled },
    },
  }),
]);

export const head = style([
  reset.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
]);

export const title = style([
  reset.box,
  layered({
    ...typography.heading,
    minWidth: 0,
    color: vars.text.primary,
    selectors: {
      [`${card}:has([data-disabled]) &`]: { color: vars.text.secondary },
    },
  }),
]);

export const content = style([
  reset.box,
  layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5], minWidth: 0 }),
]);

export const description = style([
  reset.box,
  layered({ ...typography.bodyDense, color: vars.text.secondary }),
]);
