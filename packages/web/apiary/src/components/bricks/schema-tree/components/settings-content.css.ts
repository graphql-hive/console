import { style, typography, vars } from '../../../../theme';

export const settingsContentStyles = {
  container: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
  }),
  divider: style({ display: 'block', height: '1px', backgroundColor: vars.border.default }),
  title: style({
    ...typography.label,
    color: vars.text.secondary,
  }),
  // A heading that carries a shortcut chip, kept at the trailing edge like the
  // one on a labeled control.
  titleRow: style({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: vars.space[4],
  }),
  group: style({
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[1.5],
  }),
  option: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    ...typography.bodyDense,
    color: vars.text.primary,
    cursor: 'pointer',
  }),

  // Like `option`, but the text takes the slack so the shortcut sits at the
  // trailing edge however long the label is.
  shortcutOption: style({
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    ...typography.bodyDense,
    color: vars.text.primary,
    cursor: 'pointer',
  }),

  optionText: style({
    flex: 1,
    marginRight: vars.space[4],
  }),
  radio: style({
    display: 'grid',
    placeItems: 'center',
    width: 16,
    height: 16,
    padding: 0,
    borderRadius: '50%',
    border: `1px solid ${vars.border.control}`,
    backgroundColor: vars.bg.inset,
    cursor: 'pointer',
    selectors: {
      '&[data-checked]': {
        borderColor: vars.accent.line,
      },
    },
  }),
  indicator: style({
    width: 8,
    height: 8,
    borderRadius: '50%',
    backgroundColor: vars.accent.line,
    selectors: {
      '&[data-unchecked]': {
        display: 'none',
      },
    },
  }),

  // The radio pair with square corners. Base UI exposes the same
  // data-checked/data-unchecked attributes, so the states carry over.
  checkbox: style({
    display: 'grid',
    placeItems: 'center',
    width: 16,
    height: 16,
    padding: 0,
    borderRadius: vars.radius.xs,
    border: `1px solid ${vars.border.control}`,
    backgroundColor: vars.bg.inset,
    cursor: 'pointer',
    selectors: {
      '&[data-checked]': {
        borderColor: vars.accent.line,
      },
    },
  }),

  // A filled square rather than a checkmark: the icon set has no check glyph,
  // and the filled shape already reads as "on" from the radio above.
  checkIndicator: style({
    width: 8,
    height: 8,
    borderRadius: 1,
    backgroundColor: vars.accent.line,
    selectors: {
      '&[data-unchecked]': {
        display: 'none',
      },
    },
  }),
};
