import { style, typography, vars } from '../../../theme';

export const variablesFormStyles = {
  container: style({ display: 'flex', flexDirection: 'column', minWidth: 0 }, 'variables-form'),

  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3],
      padding: `${vars.space[0.5]} ${vars.space[2]} ${vars.space[1.5]}`,
    },
    'variables-form-head',
  ),

  title: style({ ...typography.label, color: vars.text.secondary }, 'variables-form-title'),

  rule: style({ flex: '1 1 0', height: 1, background: vars.border.subtle }, 'variables-form-rule'),

  rows: style(
    {
      display: 'flex',
      flexDirection: 'column',
      maxHeight: '22.5rem',
      paddingInline: vars.space[2],
      overflowY: 'auto',
    },
    'variables-form-rows',
  ),

  row: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      minHeight: '1.875rem',
      paddingBlock: '0.1875rem',
    },
    'variables-form-row',
  ),

  groupTitle: style(
    { display: 'flex', alignItems: 'baseline', gap: vars.space[2], minWidth: 0 },
    'variables-form-group-title',
  ),

  name: style(
    {
      ...typography.codeSmall,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.primary,
    },
    'variables-form-name',
  ),

  // Beside a scalar's input the name takes the room that is left.
  nameFill: style({ flex: '1 1 0' }, 'variables-form-name-fill'),

  type: style(
    {
      ...typography.codeSmall,
      flex: '1 1 0',
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.tertiary,
    },
    'variables-form-type',
  ),

  meta: style(
    { ...typography.help, flex: 'none', color: vars.text.tertiary },
    'variables-form-meta',
  ),

  input: style({ flex: 'none', width: '50%', minWidth: 0 }, 'variables-form-input'),

  itemInput: style({ flex: '1 1 0', minWidth: 0 }, 'variables-form-item-input'),

  error: style(
    {
      ...typography.help,
      display: 'flex',
      justifyContent: 'flex-end',
      paddingBlockEnd: vars.space[1],
      color: vars.status.danger,
    },
    'variables-form-error',
  ),

  errorText: style({ width: '50%' }, 'variables-form-error-text'),

  message: style(
    {
      ...typography.bodyDense,
      padding: `${vars.space[1.5]} ${vars.space[2]}`,
      color: vars.text.secondary,
    },
    'variables-form-message',
  ),
};
