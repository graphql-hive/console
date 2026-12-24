import { typography, vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

// Figma leaves 8px between the rows of a month.
const day = style([resetStyles.box, layered({ padding: 0, paddingBlockStart: vars.space[2] })]);
const end = style({});
const middle = style({});
const disabled = style({});

export const dateRangeCalendarStyles = {
  root: style([resetStyles.box, layered({ padding: vars.space[4], color: vars.text.primary })]),

  months: style([
    resetStyles.box,
    layered({ position: 'relative', display: 'flex', gap: vars.space[8] }),
  ]),

  month: style([
    resetStyles.box,
    layered({ display: 'flex', flexDirection: 'column', gap: vars.space[2] }),
  ]),

  caption: style([resetStyles.box, layered({ display: 'flex', alignItems: 'center' })]),

  captionLabel: style([resetStyles.box, layered({ ...typography.label })]),

  /** Previous and next, at the end of the caption row. */
  nav: style([
    resetStyles.box,
    layered({
      position: 'absolute',
      insetBlockStart: `calc(${vars.space[1]} * -1)`,
      insetInlineEnd: 0,
      display: 'flex',
      gap: vars.space[0.5],
    }),
  ]),

  navButton: style([
    resetStyles.box,
    layered({
      ...focusRing,
      ...transition('background-color'),
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: vars.space[6],
      height: vars.space[6],
      borderRadius: vars.radius.sm,
      color: vars.text.secondary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover:not([aria-disabled="true"])': { background: vars.fill.neutral },
        '&[aria-disabled="true"]': { color: vars.text.disabled, cursor: 'not-allowed' },
      },
    }),
  ]),

  // Figma draws a month 248px wide: seven days of 35.4px.
  grid: style([
    resetStyles.box,
    layered({ width: '15.5rem', borderCollapse: 'collapse', tableLayout: 'fixed' }),
  ]),

  weekday: style([
    resetStyles.box,
    layered({
      ...typography.label,
      height: vars.space[7],
      padding: 0,
      color: vars.text.tertiary,
      textAlign: 'center',
    }),
  ]),

  day,
  end,
  middle,
  disabled,
  selected: style({}),
  hidden: style(layered({ visibility: 'hidden' })),

  dayButton: style([
    resetStyles.box,
    layered({
      ...typography.label,
      ...focusRing,
      ...transition('background-color'),
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      height: vars.space[7],
      borderRadius: vars.radius.xs,
      color: vars.text.primary,
      cursor: 'pointer',
      selectors: {
        ...focusRing.selectors,
        '&:hover': { background: vars.bg.hover },
        [`${middle} &`]: { background: vars.bg.selected },
        [`${end} &`]: { background: vars.fill.primary, color: vars.on.primary },
        [`${disabled} &`]: {
          background: 'transparent',
          color: vars.text.disabled,
          cursor: 'not-allowed',
        },
      },
    }),
  ]),
};
