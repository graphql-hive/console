import { typography, vars } from '@graphql-hive/design-tokens';
import { edge } from '@graphql-hive/honeycomb-primitives/styles/edge';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style } from '@vanilla-extract/css';

const current = '&[aria-current]';
const hover = '&:hover:not([aria-current])';

// The current row is a raised pill; hover is a flat fill.
const rowBase = layered({
  ...focusRing,
  ...transition('background-color', 'color', 'box-shadow'),
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  paddingInline: vars.space[3],
  borderRadius: vars.radius.md,
  color: vars.text.secondary,
  cursor: 'pointer',
  userSelect: 'none',
  selectors: {
    ...focusRing.selectors,
    [hover]: { background: vars.fill.neutral, color: vars.text.primary },
    [current]: {
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
      color: vars.text.primary,
    },
  },
});

const item = style([
  resetStyles.box,
  rowBase,
  layered({
    ...typography.body,
    ...transition('background-color', 'color', 'box-shadow', 'gap', 'padding'),
    height: '2.125rem',
    selectors: {
      [current]: typography.bodyStrong,
      '&[data-collapsed]': { gap: 0, paddingInline: vars.space[2.5] },
    },
  }),
]);

const sidebar = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    ...transition('width'),
    flex: 'none',
    width: '11rem',
    height: '100%',
    overflowX: 'hidden',
    selectors: {
      '&[data-collapsed]': { width: '3.5rem' },
    },
  }),
]);

const scroll = style(layered({ flex: 1 }));

const inner = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    gap: vars.space[0.5],
    ...transition('padding'),
    paddingBlock: `${vars.space[1]} ${vars.space[4]}`,
    paddingInline: vars.space[2],
    selectors: {
      [`${sidebar}[data-collapsed] &`]: { paddingInline: vars.space[2.5] },
    },
  }),
]);

export const sidebarStyles = {
  item,

  itemIcon: style([
    resetStyles.box,
    layered({
      ...transition('color'),
      display: 'flex',
      flex: 'none',
      color: vars.text.tertiary,
      selectors: {
        [`${item}:hover:not([aria-current]) &`]: { color: vars.text.secondary },
        [`${item}[aria-current] &`]: { color: vars.text.primary },
      },
    }),
  ]),

  itemLabel: style([
    resetStyles.box,
    layered({
      ...transition('opacity'),
      flex: 1,
      ...truncate,
      selectors: {
        // The collapsed row is only as wide as its icon, so the label has no room; it is still
        // read by assistive technology.
        [`${item}[data-collapsed] &`]: { opacity: 0 },
      },
    }),
  ]),

  itemKey: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      selectors: {
        [`${item}[data-collapsed] &`]: { display: 'none' },
      },
    }),
  ]),

  pageItem: style([
    resetStyles.box,
    rowBase,
    layered({
      ...typography.bodyDense,
      paddingBlock: vars.space[1.5],
      selectors: {
        [current]: typography.bodyDenseStrong,
      },
    }),
  ]),

  sidebar,
  scroll,
  inner,

  toggle: style([
    resetStyles.box,
    layered({
      ...transition('padding'),
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      height: '2.125rem',
      paddingInlineStart: vars.space[1.5],
      selectors: {
        [`${sidebar}[data-collapsed] &`]: { paddingInlineStart: vars.space[1] },
      },
    }),
  ]),

  flyout: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5], width: '12.5rem' }),
  ]),

  // A flyout page looks like a menu row: flat hover, and the current page on the selected fill.
  flyoutRow: style([
    resetStyles.box,
    layered({
      ...typography.body,
      ...focusRing,
      ...transition('background-color', 'box-shadow'),
      display: 'flex',
      alignItems: 'center',
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      borderRadius: vars.radius.md,
      color: vars.text.primary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { background: vars.bg.hover },
        '&[aria-current]': {
          ...typography.bodyStrong,
          background: vars.bg.selected,
          boxShadow: edge(vars.accent.selectedEdge),
        },
      },
    }),
  ]),

  list: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] }),
  ]),

  entry: style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]),
  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  divider: style([
    resetStyles.box,
    layered({
      flex: 'none',
      height: '1px',
      marginBlock: vars.space[2],
      background: vars.border.subtle,
    }),
  ]),

  // The page list opens by growing its grid row, so it can animate to a height it doesn't know.
  pagesWrap: style([
    resetStyles.box,
    layered({
      ...transition('grid-template-rows'),
      display: 'grid',
      gridTemplateRows: '0fr',
      selectors: {
        '&[data-open]': { gridTemplateRows: '1fr' },
      },
    }),
  ]),

  // Clips the list while it grows. The end padding leaves room for the current pill's shadow.
  pagesClip: style([
    resetStyles.box,
    layered({
      minHeight: 0,
      marginInlineEnd: `calc(-1 * ${vars.space[1]})`,
      paddingInlineStart: vars.space[5],
      paddingInlineEnd: vars.space[1],
      overflow: 'hidden',
    }),
  ]),

  pages: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      marginBlockStart: vars.space[0.5],
      paddingBlock: `${vars.space[0.5]} ${vars.space[1.5]}`,
      paddingInlineStart: vars.space[2],
      boxShadow: `inset 1px 0 0 0 ${vars.border.default}`,
    }),
  ]),
};
