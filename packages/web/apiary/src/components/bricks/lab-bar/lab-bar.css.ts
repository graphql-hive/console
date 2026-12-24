import { truncate } from '@graphql-hive/honeycomb-primitives/styles/truncate';
import { style, typography, vars } from '../../../theme';

export const labBarStyles = {
  bar: style({ display: 'flex', alignItems: 'center', gap: vars.space[3], minWidth: 0 }, 'lab-bar'),

  endpoint: style(
    {
      ...typography.codeSmall,
      minWidth: 0,
      ...truncate,
      color: vars.text.secondary,
    },
    'lab-bar-endpoint',
  ),

  mode: style({ display: 'flex', flex: 'none' }, 'lab-bar-mode'),

  settings: style(
    { display: 'flex', flexDirection: 'column', gap: vars.space[3.5], width: '100%' },
    'lab-bar-settings',
  ),

  settingsTitle: style(
    { ...typography.voiceHeading, color: vars.text.primary },
    'lab-bar-settings-title',
  ),

  settingsNote: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'lab-bar-settings-note',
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
