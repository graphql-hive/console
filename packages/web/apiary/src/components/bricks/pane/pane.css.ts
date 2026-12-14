import { style, typography, vars } from '../../../theme';

const container = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  minWidth: 0,
  border: `1px solid ${vars.border.subtle}`,
  borderRadius: vars.radius.md,
  overflow: 'hidden',
} as const;

export const paneStyles = {
  surface: style({ ...container, background: vars.bg.surface }, 'pane'),

  raised: style({ ...container, background: vars.bg.raised }, 'pane-raised'),

  // Height, padding and gap differ by what the bar holds, so each pane sets them.
  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      flex: 'none',
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'pane-head',
  ),

  note: style(
    {
      ...typography.bodyDense,
      flex: 'none',
      padding: `${vars.space[2.5]} ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
      color: vars.text.secondary,
    },
    'pane-note',
  ),

  message: style(
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1.5],
      padding: `${vars.space[5]} ${vars.space[3.5]} ${vars.space[3.5]}`,
    },
    'pane-message',
  ),

  messageTitle: style({ ...typography.bodyStrong, color: vars.text.primary }, 'pane-message-title'),

  messageBody: style(
    { ...typography.bodyDense, maxWidth: '30rem', color: vars.text.secondary },
    'pane-message-body',
  ),

  messageDetail: style(
    { ...typography.codeSmall, color: vars.text.tertiary, overflowWrap: 'anywhere' },
    'pane-message-detail',
  ),
};
