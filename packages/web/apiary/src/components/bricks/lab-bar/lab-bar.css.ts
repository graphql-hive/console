import { style, typography, vars } from '../../../theme';

export const labBarStyles = {
  bar: style({ display: 'flex', alignItems: 'center', gap: vars.space[3], minWidth: 0 }, 'lab-bar'),

  endpoint: style(
    {
      ...typography.codeSmall,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.secondary,
    },
    'lab-bar-endpoint',
  ),

  mode: style({ display: 'flex', flex: 'none' }, 'lab-bar-mode'),

  preflight: style(
    { display: 'flex', flex: 'none', alignItems: 'center', gap: vars.space[1.5] },
    'lab-bar-preflight',
  ),

  settings: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[3.5], width: '100%' },
    'lab-bar-settings',
  ),

  settingsHead: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[1] },
    'lab-bar-settings-head',
  ),

  settingsTitle: style(
    { ...typography.voiceHeading, color: vars.text.primary },
    'lab-bar-settings-title',
  ),

  settingsField: style(
    { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: vars.space[1.5] },
    'lab-bar-settings-field',
  ),

  settingsLabel: style(
    { ...typography.label, color: vars.text.secondary },
    'lab-bar-settings-label',
  ),

  settingsNote: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'lab-bar-settings-note',
  ),

  settingsActions: style(
    { display: 'flex', justifyContent: 'flex-end', gap: vars.space[2] },
    'lab-bar-settings-actions',
  ),

  end: style(
    {
      display: 'flex',
      flex: 'none',
      alignItems: 'center',
      gap: vars.space[1],
      marginInlineStart: 'auto',
    },
    'lab-bar-end',
  ),
};
