import { style, vars } from '../../../theme';

export const labPanelStyles = {
  head: style(
    {
      minHeight: '2.5625rem',
      padding: `${vars.space[1]} ${vars.space[3.5]} ${vars.space[1]} ${vars.space[2]}`,
    },
    'lab-panel-head',
  ),

  body: style({ flex: '1 1 0', minHeight: 0 }, 'lab-panel-body'),
};
