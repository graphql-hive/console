import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { layered } from '../styles/layered';
import { transition } from '../styles/motion';
import * as reset from '../styles/reset.css';

const column = layered({ display: 'flex', flexDirection: 'column', gap: vars.space[0.5] });

const truncate = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

export const list = style([column, layered({ minWidth: 'max(12rem, var(--anchor-width))' })]);

export const wide = style(layered({ minWidth: '18.5rem' }));

// A submenu is anchored to a row, so it doesn't take the anchor's width.
export const submenu = style([column, layered({ minWidth: '12rem' })]);

const groupBase = style([reset.box, column]);

export const group = styleVariants({
  plain: [groupBase],
  highlight: [
    groupBase,
    layered({
      padding: vars.space[1],
      borderRadius: vars.radius.lg,
      background: vars.bg.inset,
    }),
  ],
});

const edge = (color: string) => `inset 0 0 0 1px ${color}`;

export const row = style([
  reset.box,
  layered({
    ...transition('background-color', 'box-shadow'),
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
    borderRadius: vars.radius.md,
    outline: 0,
    color: vars.text.primary,
    cursor: 'default',
    userSelect: 'none',
    selectors: {
      '&[data-tone="danger"]': { color: vars.status.danger },
      // A row keeps its hover fill while the submenu it opened is showing.
      '&:is([data-highlighted], [data-popup-open])': { background: vars.bg.hover },
      // A row on the inset band lifts on hover, because bg/hover would match the band.
      [`${group.highlight} &[data-highlighted]`]: {
        background: vars.bg.raised,
        boxShadow: edge(vars.border.subtle),
      },
      '[data-keyboard] &[data-highlighted], &[aria-current]': {
        background: vars.bg.selected,
        boxShadow: edge(vars.accent.selectedEdge),
      },
      '&[data-disabled]': { color: vars.text.disabled },
      '&[data-indent]': { paddingInlineStart: `calc(${vars.space[2.5]} + ${vars.space[6]})` },
      '&[data-unseen]::before': {
        content: '',
        position: 'absolute',
        insetInlineStart: 0,
        insetBlock: vars.space[2],
        width: '2px',
        borderRadius: '1px',
        background: vars.accent.line,
      },
    },
  }),
]);

export const info = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
    color: vars.text.primary,
  }),
]);

export const lead = style([
  reset.box,
  layered({
    display: 'flex',
    flex: 'none',
    color: vars.text.secondary,
    selectors: {
      [`${row}[data-tone="danger"] &`]: { color: vars.status.danger },
      [`${row}[data-disabled] &`]: { color: vars.text.disabled },
    },
  }),
]);

export const text = style([
  reset.box,
  layered({ display: 'flex', flex: 1, flexDirection: 'column' }),
]);

export const titleRow = style([
  reset.box,
  // The title's line height, so a Tag beside the title doesn't make the row taller.
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[2], height: '1.25rem' }),
]);

export const title = style([
  reset.box,
  layered({
    ...typography.body,
    ...truncate,
    selectors: {
      [`${row}[aria-current] &`]: typography.bodyStrong,
    },
  }),
]);

const quiet = layered({
  ...typography.help,
  color: vars.text.tertiary,
  selectors: {
    [`${row}[data-disabled] &`]: { color: vars.text.disabled },
  },
});

export const subtitle = style([reset.box, quiet, layered(truncate)]);

export const type = style([reset.box, quiet, layered({ flex: 'none', whiteSpace: 'nowrap' })]);

export const trailing = style([
  reset.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.tertiary }),
]);

export const check = style([
  reset.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
]);

// Actions take no room until the row is hovered or focused, then slide in beside the row's end.
export const actions = style([
  reset.box,
  layered({
    ...transition('opacity', 'width', 'margin-inline-start'),
    display: 'flex',
    flex: 'none',
    gap: vars.space[2],
    width: 0,
    marginInlineStart: `calc(-1 * ${vars.space[3]})`,
    overflow: 'hidden',
    opacity: 0,
    selectors: {
      [`${row}[data-highlighted] &`]: { marginInlineStart: 0, opacity: 1 },
      [`${row}[data-highlighted] &[data-count="1"]`]: { width: '1rem' },
      [`${row}[data-highlighted] &[data-count="2"]`]: {
        width: `calc(2rem + ${vars.space[2]})`,
      },
    },
  }),
]);

export const action = style([
  reset.box,
  layered({
    ...transition('color'),
    display: 'flex',
    flex: 'none',
    borderRadius: vars.radius.xs,
    color: vars.text.secondary,
    cursor: 'pointer',
    selectors: {
      '&:is(:hover, [data-active])': { color: vars.text.primary },
      // Inside the icon's box, because the actions strip clips what is outside it.
      '&[data-active]': { background: vars.fill.neutral },
    },
  }),
]);

export const linkRow = style([
  reset.box,
  layered({
    ...transition('background-color', 'box-shadow'),
    display: 'flex',
    alignItems: 'center',
    minHeight: '2rem',
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
    borderRadius: vars.radius.md,
    outline: 0,
    selectors: {
      '&[data-highlighted]': { background: vars.bg.hover },
      '[data-keyboard] &[data-highlighted]': {
        background: vars.bg.selected,
        boxShadow: edge(vars.accent.selectedEdge),
      },
    },
  }),
]);

export const divider = style([
  reset.box,
  layered({
    flex: 'none',
    height: '1px',
    marginBlock: vars.space[1],
    background: vars.border.subtle,
  }),
]);

export const sectionHead = style([
  reset.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[1.5],
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
  }),
]);

export const head = style([
  reset.box,
  layered({ display: 'flex', flex: 1, alignItems: 'center', gap: vars.space[3] }),
]);

export const headLead = style([
  reset.box,
  layered({ display: 'flex', alignItems: 'center', gap: vars.space[1.5], minHeight: '1.125rem' }),
]);

export const headLabel = style([
  reset.box,
  layered({ ...typography.overline, color: vars.text.tertiary }),
]);

export const headRule = style([
  reset.box,
  layered({ flex: 1, height: '1px', background: vars.border.default }),
]);

export const headAction = style([
  reset.box,
  layered({
    ...transition('color'),
    position: 'relative',
    display: 'flex',
    flex: 'none',
    outline: 0,
    color: vars.text.disabled,
    cursor: 'pointer',
    selectors: {
      // The hover square is 20px behind a 16px icon.
      '&::before': {
        ...transition('background-color'),
        content: '',
        position: 'absolute',
        inset: '-2px',
        borderRadius: vars.radius.xs,
      },
      '&:is(:hover, :focus-visible)': { color: vars.text.secondary },
      '&:is(:hover, :focus-visible)::before': { background: vars.bg.hover },
    },
  }),
]);

export const headActionIcon = style(layered({ position: 'relative', display: 'flex' }));
