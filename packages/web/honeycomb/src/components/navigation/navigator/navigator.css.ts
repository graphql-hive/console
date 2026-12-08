import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { steadyTransition, transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, styleVariants } from '@vanilla-extract/css';

const widths = { places: '55rem', orgs: '27.5rem', pins: '45rem' };

const panelBase = style([
  resetStyles.box,
  layered({ ...steadyTransition('width', 'height'), overflow: 'hidden' }),
]);

const viewBase = style([resetStyles.box, layered({ display: 'flex', flexDirection: 'column' })]);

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

// Focus rings sit inside, because the panel clips what is outside it.
const insideRing = { ...focusRing, outlineOffset: '-2px' };

const organization = style([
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

export const navigatorStyles = {
  /** The box that changes size between views. Its height is measured from the view inside. */
  panel: styleVariants(widths, width => [panelBase, layered({ width })]),

  // A view keeps its own width, so its content doesn't reflow while the panel changes size.
  view: styleVariants(widths, width => [viewBase, layered({ width })]),

  columns: style([resetStyles.box, layered({ display: 'flex', height: '19.5rem' })]),

  projectsColumn: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flex: 'none',
      flexDirection: 'column',
      width: '17.5rem',
      boxShadow: `inset -1px 0 0 ${vars.border.subtle}`,
    }),
  ]),

  column: styleVariants({
    projects: [columnBase],
    targets: [columnBase, layered({ flex: 'none', width: '17.5rem' })],
    graphs: [columnBase],
  }),

  listScroll: style(layered({ flex: 1 })),

  list: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
    }),
  ]),

  organization,
  organizationName: style([resetStyles.box, layered({ flex: 1, ...truncate })]),

  caret: style([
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
  ]),

  foot: style([
    resetStyles.box,
    layered({ flex: 'none', paddingInline: vars.space[2], paddingBlockEnd: vars.space[2] }),
  ]),

  footLink: style([
    resetStyles.box,
    layered({
      display: 'flex',
      alignItems: 'center',
      minHeight: '2rem',
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
    }),
  ]),

  pinned: style([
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
  ]),

  pinnedIcon: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.secondary }),
  ]),

  pinnedArrow: style([
    resetStyles.box,
    layered({ display: 'flex', flex: 'none', color: vars.text.tertiary }),
  ]),

  spacer: style([resetStyles.box, layered({ flex: 1 })]),

  organizationsScroll: style(layered({ maxHeight: '19.5rem' })),

  organizations: style([
    resetStyles.box,
    layered({
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[0.5],
      padding: vars.space[2],
    }),
  ]),

  noMatch: style([
    resetStyles.box,
    layered({
      ...typography.bodyDense,
      paddingBlock: vars.space[1.5],
      paddingInline: vars.space[2.5],
      color: vars.text.secondary,
    }),
  ]),
};
