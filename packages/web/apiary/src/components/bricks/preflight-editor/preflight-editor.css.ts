import { style, typography, vars } from '../../../theme';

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

  note: style(
    { ...typography.bodyDense, flex: '1 1 0', minWidth: 0, color: vars.text.secondary },
    'preflight-editor-note',
  ),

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
