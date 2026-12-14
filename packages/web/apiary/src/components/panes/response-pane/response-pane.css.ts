import { style, typography, vars } from '../../../theme';

const bar = { height: '0.625rem', borderRadius: '0.25rem', background: vars.fill.neutral };

export const responsePaneStyles = {
  events: style({ display: 'flex', flexDirection: 'column' }, 'response-pane-events'),

  event: style(
    {
      ...typography.codeSmall,
      display: 'flex',
      gap: vars.space[3],
      padding: `${vars.space[1.5]} ${vars.space[3.5]}`,
      borderBlockEnd: `1px solid ${vars.border.subtle}`,
    },
    'response-pane-event',
  ),

  eventTime: style({ flex: 'none', color: vars.text.tertiary }, 'response-pane-event-time'),

  eventBody: style(
    {
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: vars.text.primary,
    },
    'response-pane-event-body',
  ),

  disconnected: style(
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      paddingBlockEnd: vars.space[3],
      borderBlockEnd: `1px solid ${vars.border.subtle}`,
    },
    'response-pane-disconnected',
  ),

  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minWidth: 0,
      background: vars.bg.surface,
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      overflow: 'hidden',
    },
    'response-pane',
  ),

  head: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[3.5],
      flex: 'none',
      minHeight: '2.5625rem',
      padding: `0 ${vars.space[3.5]}`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'response-pane-head',
  ),

  spacer: style({ flex: '1 1 0', minWidth: 0 }, 'response-pane-spacer'),

  meta: style(
    { ...typography.codeSmall, flex: 'none', color: vars.text.tertiary },
    'response-pane-meta',
  ),

  view: style({ flex: '1 1 0', minHeight: 0, overflow: 'auto' }, 'response-pane-view'),

  editor: style({ flex: '1 1 0', minHeight: 0 }, 'response-pane-editor'),

  sectionHead: style(
    {
      display: 'flex',
      alignItems: 'center',
      gap: vars.space[2],
      padding: `${vars.space[3.5]} ${vars.space[3.5]} ${vars.space[1.5]}`,
    },
    'response-pane-section-head',
  ),

  sectionTitle: style(
    { ...typography.code, color: vars.text.primary, overflowWrap: 'anywhere' },
    'response-pane-section-title',
  ),

  sectionDetail: style(
    { ...typography.help, flex: 'none', color: vars.text.tertiary },
    'response-pane-section-detail',
  ),

  actions: style(
    { display: 'flex', gap: vars.space[3.5], padding: `${vars.space[3]} ${vars.space[3.5]}` },
    'response-pane-actions',
  ),

  message: style(
    {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      gap: vars.space[1.5],
      padding: `${vars.space[5]} ${vars.space[3.5]} ${vars.space[3.5]}`,
    },
    'response-pane-message',
  ),

  messageTitle: style(
    { ...typography.bodyStrong, color: vars.text.primary },
    'response-pane-message-title',
  ),

  messageBody: style(
    { ...typography.bodyDense, color: vars.text.secondary },
    'response-pane-message-body',
  ),

  messageDetail: style(
    { ...typography.codeSmall, color: vars.text.tertiary, overflowWrap: 'anywhere' },
    'response-pane-message-detail',
  ),

  skeleton: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[3.5],
      padding: `1.125rem ${vars.space[3.5]} ${vars.space[3.5]}`,
    },
    'response-pane-skeleton',
  ),

  skeletonBar: {
    1: style({ ...bar, width: '10rem' }),
    2: style({ ...bar, width: '15.375rem' }),
    3: style({ ...bar, width: '20.75rem' }),
    4: style({ ...bar, width: '11.75rem' }),
    5: style({ ...bar, width: '17.125rem' }),
    6: style({ ...bar, width: '22.5rem' }),
  },
};
