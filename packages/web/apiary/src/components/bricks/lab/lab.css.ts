import { style, vars } from '../../../theme';

export const labStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[3], height: '100%', minHeight: 0 },
    'lab',
  ),

  workspace: style({ flex: '1 1 0', minHeight: 0 }, 'lab-workspace'),
};
