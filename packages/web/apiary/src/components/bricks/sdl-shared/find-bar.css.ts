import { style, typography, vars } from '../../../theme';

export const findBarStyles = {
  bar: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    height: '44px',
    paddingInline: vars.space[1.5],
    fontFamily: vars.font.sans,
    color: vars.text.secondary,
  }),

  field: style({ flex: 1, minWidth: 0 }),

  heading: style({
    flexShrink: 0,
    alignSelf: 'stretch',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: vars.space[2],
    // Over the annotation column, so out to the bar's edge.
    marginInlineEnd: `calc(-1 * ${vars.space[1.5]})`,
    paddingInlineEnd: vars.space[3.5],
    ...typography.overline,
    color: vars.text.tertiary,
  }),

  label: style({ marginInlineStart: 'auto' }),

  divider: style({
    width: '1px',
    height: '1rem',
    backgroundColor: vars.border.default,
  }),
};
