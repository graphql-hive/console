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

  // After the Preflight button's label while its script has a draft.
  unsaved: style(
    {
      display: 'block',
      flex: 'none',
      width: '0.4375rem',
      height: '0.4375rem',
      borderRadius: vars.radius.full,
      background: vars.accent.line,
    },
    'lab-bar-unsaved',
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

  // The gear and the host's controls, drawn like PageToolbar.
  tray: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[0.5],
      padding: vars.space[0.5],
      borderRadius: vars.radius.md,
      background: vars.bg.surface,
      boxShadow: vars.shadow.lift,
    },
    'lab-bar-tray',
  ),
};
