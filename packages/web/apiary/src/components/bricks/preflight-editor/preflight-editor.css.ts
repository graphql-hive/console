import { style, vars } from '../../../theme';

export const preflightEditorStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
    'preflight-editor',
  ),

  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      padding: `${vars.space[2]} ${vars.space[2.5]} ${vars.space[2]} ${vars.space[3.5]}`,
    },
    'preflight-editor-head',
  ),

  spacer: style({ flex: '1 1 0' }, 'preflight-editor-spacer'),

  banner: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2],
      padding: `0 ${vars.space[3.5]} ${vars.space[2.5]}`,
    },
    'preflight-editor-banner',
  ),

  editor: style({ flex: '1 1 0', minHeight: 0 }, 'preflight-editor-editor'),
};
