import { typography, vars } from '@graphql-hive/design-tokens';
import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { edge } from '../../../styles/edge';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

const card = style([
  resetStyles.box,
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
    boxShadow: `${edge(vars.border.subtle)}, ${vars.shadow.card}`,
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
        boxShadow: edge(vars.border.subtle),
        cursor: 'not-allowed',
      },
    },
  }),
]);

const option = style([
  resetStyles.box,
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

export const radioGroupStyles = {
  group: recipe({
    base: [resetStyles.box, layered({ display: 'flex', minWidth: 0 })],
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
  }),

  card,

  radio: style([
    resetStyles.box,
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
      boxShadow: edge(vars.border.control),
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&[data-checked]': {
          background: vars.fill.primary,
          boxShadow: edge(vars.fill.primaryEdge),
        },
        '&[data-disabled]': { opacity: 0.5, cursor: 'not-allowed' },
        // In a card the ring goes around the card.
        [`${card} &:focus-visible`]: { outlineColor: 'transparent' },
      },
    }),
  ]),

  dot: style([
    resetStyles.box,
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
  ]),

  option,

  label: style([
    resetStyles.box,
    layered({
      ...typography.body,
      color: vars.text.primary,
      selectors: {
        [`${option}:has([data-disabled]) &`]: { color: vars.text.disabled },
      },
    }),
  ]),

  head: style([
    resetStyles.box,
    layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], minWidth: 0 }),
  ]),

  tag: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', marginInlineStart: 'auto' }),
  ]),

  title: style([
    resetStyles.box,
    layered({
      ...typography.heading,
      minWidth: 0,
      color: vars.text.primary,
      selectors: {
        [`${card}:has([data-disabled]) &`]: { color: vars.text.secondary },
      },
    }),
  ]),

  content: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[1.5], minWidth: 0 }),
  ]),

  description: style([
    resetStyles.box,
    layered({ ...typography.bodyDense, color: vars.text.secondary }),
  ]),
};
