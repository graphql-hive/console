import { style, typography, vars } from '../../../theme';

// The second half of the form, less the padding at the end of a row.
const VALUE_COLUMN = `calc(50cqi - ${vars.space[2]})`;
const TYPE_COLUMN = '23cqi';

const metaBase = {
  ...typography.help,
  display: 'block',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  color: vars.text.tertiary,
} as const;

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

  // The rows measure their columns against this, so the columns line up at every depth.
  rows: style(
    {
      containerType: 'inline-size',
      display: 'flex',
      flexDirection: 'column',
      maxHeight: '22.5rem',
      overflowX: 'hidden',
      overflowY: 'auto',
    },
    'variables-form-rows',
  ),

  block: style({ position: 'relative', isolation: 'isolate' }, 'variables-form-block'),

  // Painted from far past the start edge, so the stripe is as wide as the form at any depth.
  striped: style(
    {
      selectors: {
        '&::before': {
          content: '""',
          position: 'absolute',
          zIndex: -1,
          insetBlock: 0,
          insetInlineStart: '-100vmax',
          insetInlineEnd: 0,
          background: vars.bg.inset,
        },
      },
    },
    'variables-form-striped',
  ),

  row: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      minHeight: '1.875rem',
      paddingBlock: '0.1875rem',
      paddingInline: vars.space[2],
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

  // The name takes the room the columns after it leave.
  nameFill: style({ flex: '1 1 0' }, 'variables-form-name-fill'),

  type: style(
    {
      ...typography.codeSmall,
      flex: `0 0 ${TYPE_COLUMN}`,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.tertiary,
    },
    'variables-form-type',
  ),

  // A head's meta starts where the inputs start. Each icon button after it takes 1.75rem.
  meta: {
    0: style({ ...metaBase, width: VALUE_COLUMN }, 'variables-form-meta'),
    1: style({ ...metaBase, width: `calc(${VALUE_COLUMN} - 1.75rem)` }, 'variables-form-meta-1'),
    2: style({ ...metaBase, width: `calc(${VALUE_COLUMN} - 3.5rem)` }, 'variables-form-meta-2'),
  },

  value: style({ flex: 'none', width: VALUE_COLUMN, minWidth: 0 }, 'variables-form-value'),

  unset: style(
    { display: 'flex', alignItems: 'center', gap: vars.space[2] },
    'variables-form-unset',
  ),

  unsetText: style(
    { ...typography.help, flex: '1 1 0', color: vars.text.tertiary },
    'variables-form-unset-text',
  ),

  toggle: style(
    { display: 'flex', alignItems: 'center', gap: vars.space[2], minHeight: '1.5rem' },
    'variables-form-toggle',
  ),

  toggleValue: style(
    { ...typography.codeSmall, flex: '1 1 0', minWidth: 0, color: vars.text.primary },
    'variables-form-toggle-value',
  ),

  toggleUnset: style(
    {
      ...typography.codeSmall,
      flex: '1 1 0',
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.tertiary,
    },
    'variables-form-toggle-unset',
  ),

  itemInput: style({ flex: '1 1 0', minWidth: 0 }, 'variables-form-item-input'),

  error: style(
    {
      ...typography.help,
      display: 'flex',
      justifyContent: 'flex-end',
      paddingBlockEnd: vars.space[1],
      paddingInlineEnd: vars.space[2],
      color: vars.status.danger,
    },
    'variables-form-error',
  ),

  message: style(
    {
      ...typography.bodyDense,
      padding: `${vars.space[1.5]} ${vars.space[2]}`,
      color: vars.text.secondary,
    },
    'variables-form-message',
  ),
};
