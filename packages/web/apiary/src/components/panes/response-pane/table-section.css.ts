import { style, typography, vars } from '../../../theme';

export const tableSectionStyles = {
  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[1.5]}`,
    },
    'response-pane-section-head',
  ),

  title: style(
    { ...typography.code, color: vars.text.primary, overflowWrap: 'anywhere' },
    'response-pane-section-title',
  ),

  detail: style(
    { ...typography.help, flex: 'none', color: vars.text.tertiary },
    'response-pane-section-detail',
  ),
};
