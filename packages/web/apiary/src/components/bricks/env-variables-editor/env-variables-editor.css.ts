import { style, typography, vars } from '../../../theme';

export const envVariablesEditorStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
    'env-variables-editor',
  ),

  code: style({ ...typography.codeSmall, color: vars.text.primary }, 'env-variables-editor-code'),

  editor: style({ flex: '1 1 0', minHeight: 0 }, 'env-variables-editor-editor'),
};
