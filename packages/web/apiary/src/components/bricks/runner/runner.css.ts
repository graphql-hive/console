import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { style, typography, vars } from '../../../theme';
import { EDITOR_RING } from '../editor/editor-ring';

export const runnerStyles = {
  runner: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[4], minWidth: 0 },
    'runner',
  ),

  bar: style({ display: 'flex', alignItems: 'center', gap: vars.space[3] }, 'runner-bar'),

  endpoint: style(
    {
      ...typography.codeSmall,
      flex: 1,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.primary,
    },
    'runner-endpoint',
  ),

  result: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[2.5],
      width: '21.25rem',
      paddingBlock: vars.space[3.5],
      paddingInline: vars.space[4],
    },
    'run-result',
  ),

  note: style({ ...typography.bodyDense, color: vars.text.secondary }, 'run-result-note'),

  end: style({ display: 'flex' }, 'run-result-end'),

  block: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[2], minWidth: 0 },
    'run-block',
  ),

  label: style(
    { ...typography.overline, textTransform: 'uppercase', color: vars.text.tertiary },
    'run-block-label',
  ),

  head: style(
    {
      ...focusRing,
      display: 'flex',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: vars.space[1],
      padding: 0,
      border: 0,
      borderRadius: vars.radius.xs,
      background: 'none',
      cursor: 'pointer',
    },
    'run-block-head',
  ),

  caret: style({ display: 'flex', color: vars.text.secondary }, 'run-block-caret'),

  code: style(
    {
      minWidth: 0,
      padding: `${vars.space[3]} ${vars.space[4]}`,
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      backgroundColor: vars.bg.surface,
    },
    'run-block-code',
  ),

  // The same focus ring as a field's.
  editable: style(
    {
      outline: '2px solid transparent',
      outlineOffset: '1px',
      vars: { [EDITOR_RING]: 'transparent' },
      selectors: { '&:focus-within': { outlineColor: vars.focus.ring } },
    },
    'run-block-editable',
  ),

  scroll: style({ maxHeight: '12.875rem', overflowY: 'auto' }, 'run-block-scroll'),
};
