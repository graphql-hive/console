import { recipe, style, vars } from '../../../theme';

export const connectionBarStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      gap: vars.space[2],
      width: '100%',
      padding: vars.space[2],
      backgroundColor: vars.bg.surface,
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
    },
    'connection-bar-container',
  ),

  endpoint: style({ flex: 1, minWidth: 0 }, 'connection-bar-endpoint'),

  actions: style(
    {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      gap: vars.space[1.5],
      flexShrink: 0,
    },
    'connection-bar-actions',
  ),

  status: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[1.5],
      fontSize: vars.type.label.size,
      color: vars.text.tertiary,
      whiteSpace: 'nowrap',
    },
    'connection-bar-status',
  ),

  statusDot: recipe(
    {
      base: {
        width: 8,
        height: 8,
        borderRadius: '50%',
        flexShrink: 0,
        backgroundColor: vars.border.strong,
        transition: `background-color 0.15s ${vars.motion.ease.authentic}`,
      },
      variants: {
        tone: {
          idle: {},
          connecting: { backgroundColor: vars.text.tertiary },
          connected: { backgroundColor: vars.status.success },
          error: { backgroundColor: vars.status.danger },
        },
      },
    },
    'connection-bar-status-dot',
  ),
};
