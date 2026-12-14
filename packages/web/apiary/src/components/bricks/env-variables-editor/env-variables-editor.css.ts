import { style, typography, vars } from '../../../theme';

export const envVariablesEditorStyles = {
  container: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
    'env-variables-editor',
  ),

  note: style(
    {
      ...typography.bodyDense,
      padding: `${vars.space[2.5]} ${vars.space[3.5]}`,
      borderBlockEnd: `1px solid ${vars.border.subtle}`,
      color: vars.text.secondary,
    },
    'env-variables-editor-note',
  ),

  code: style({ ...typography.codeSmall, color: vars.text.primary }, 'env-variables-editor-code'),

  editor: style({ flex: '1 1 0', minHeight: 0 }, 'env-variables-editor-editor'),
};
