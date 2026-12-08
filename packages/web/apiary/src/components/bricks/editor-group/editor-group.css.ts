import { style, vars } from '../../../theme';

export const editorGroupStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      overflow: 'hidden',
      height: '100%',
      padding: vars.space[3],
    },
    'editor-group-container',
  ),
};
