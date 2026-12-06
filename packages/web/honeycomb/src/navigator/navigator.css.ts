import { typography, vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { focusRing } from '../styles/focus';
import { layered } from '../styles/layered';
import { steadyTransition, transition } from '../styles/motion';
import { resetStyles } from '../styles/reset.css';
import { truncate } from '../styles/truncate';

const widths = { places: '55rem', orgs: '27.5rem', pins: '45rem' };

const panelBase = style([
  resetStyles.box,
  layered({ ...steadyTransition('width', 'height'), overflow: 'hidden' }),
]);

/** The box that changes size between views. Its height is measured from the view inside. */
export const panel = styleVariants(widths, width => [panelBase, layered({ width })]);

const viewBase = style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]);

// A view keeps its own width, so its content doesn't reflow while the panel changes size.
export const view = styleVariants(widths, width => [viewBase, layered({ width })]);

export const columns = style([resetStyles.box, layered({ display: 'flex', height: '19.5rem' })]);

export const projectsColumn = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 'none',
    flexDirection: 'column',
    width: '17.5rem',
    boxShadow: `inset -1px 0 0 ${vars.border.subtle}`,
  }),
]);

const columnBase = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    gap: vars.space[0.5],
    minWidth: 0,
    minHeight: 0,
    paddingBlock: `${vars.space[3]} ${vars.space[2]}`,
    paddingInline: vars.space[2],
  }),
]);

export const column = styleVariants({
  projects: [columnBase],
  targets: [columnBase, layered({ flex: 'none', width: '17.5rem' })],
  graphs: [columnBase],
});

export const list = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    gap: vars.space[0.5],
    minHeight: 0,
    overflowY: 'auto',
  }),
]);

// Focus rings sit inside, because the panel clips what is outside it.
const insideRing = { ...focusRing, outlineOffset: '-2px' };

export const organization = style([
  resetStyles.box,
  layered({
    ...typography.bodyStrong,
    ...insideRing,
    ...transition('background-color'),
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[2],
    width: '100%',
    height: '3.25rem',
    paddingInline: vars.space[4],
    boxShadow: `inset 0 -1px 0 ${vars.border.subtle}`,
    color: vars.text.primary,
    textAlign: 'start',
    cursor: 'pointer',
    selectors: {
      ...insideRing.selectors,
      '&:hover': { background: vars.bg.hover },
    },
  }),
]);

export const organizationName = style([
  resetStyles.box,
  layered({ flex: 1, ...truncate }),
]);

export const caret = style([
  resetStyles.box,
  layered({
    ...transition('transform'),
    display: 'flex',
    flex: 'none',
    color: vars.text.tertiary,
    selectors: {
      [`${organization}[aria-expanded="true"] &`]: { transform: 'rotate(180deg)' },
    },
  }),
]);

export const foot = style([
  resetStyles.box,
  layered({ flex: 'none', paddingInline: vars.space[2], paddingBlockEnd: vars.space[2] }),
]);

export const footLink = style([
  resetStyles.box,
  layered({
    display: 'flex',
    alignItems: 'center',
    minHeight: '2rem',
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
  }),
]);

export const pinned = style([
  resetStyles.box,
  layered({
    ...typography.body,
    ...insideRing,
    ...transition('background-color'),
    display: 'flex',
    flex: 'none',
    alignItems: 'center',
    gap: vars.space[2],
    width: '100%',
    paddingBlock: vars.space[3],
    paddingInline: vars.space[4],
    borderTop: `1px solid ${vars.border.subtle}`,
    color: vars.text.primary,
    textAlign: 'start',
    cursor: 'pointer',
    selectors: {
      ...insideRing.selectors,
      '&:hover': { background: vars.bg.hover },
    },
  }),
]);

export const pinnedIcon = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
]);

export const pinnedArrow = style([
  resetStyles.box,
  layered({ display: 'flex', flex: 'none', color: vars.text.tertiary }),
]);

export const spacer = style([resetStyles.box, layered({ flex: 1 })]);

export const organizations = style([
  resetStyles.box,
  layered({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[0.5],
    maxHeight: '19.5rem',
    padding: vars.space[2],
    overflowY: 'auto',
  }),
]);

export const noMatch = style([
  resetStyles.box,
  layered({
    ...typography.bodyDense,
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
    color: vars.text.secondary,
  }),
]);
