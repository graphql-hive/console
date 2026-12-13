import { style, vars } from '../../../theme';

export const labPanelStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minWidth: 0,
      background: vars.bg.raised,
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      overflow: 'hidden',
    },
    'lab-panel',
  ),

  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      flex: 'none',
      minHeight: '2.5625rem',
      padding: `${vars.space[1]} ${vars.space[3.5]} ${vars.space[1]} ${vars.space[2]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'lab-panel-head',
  ),

  body: style({ flex: '1 1 0', minHeight: 0 }, 'lab-panel-body'),
};
