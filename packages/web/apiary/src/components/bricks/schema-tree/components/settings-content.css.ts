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
};
