import { style, typography, vars } from '../../../theme';

export const responsePaneStyles = {
  // The message over the events a lost subscription leaves behind.
  disconnected: style(
    { borderBlockEnd: `1px solid ${vars.border.subtle}` },
    'response-pane-disconnected',
  ),

  head: style(
    {
      gap: vars.space[3.5],
      minHeight: '2.5625rem',
      padding: `0 ${vars.space[3.5]}`,
    },
    'response-pane-head',
  ),

  spacer: style({ flex: '1 1 0', minWidth: 0 }, 'response-pane-spacer'),

  // No box of its own, so the head lays its children out as before.
  announced: style({ display: 'contents' }, 'response-pane-announced'),

  unseen: style(
    {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
    },
    'response-pane-unseen',
  ),

  meta: style(
    { ...typography.codeSmall, flex: 'none', color: vars.text.tertiary },
    'response-pane-meta',
  ),

  view: style({ flex: '1 1 0', minHeight: 0 }, 'response-pane-view'),

  editor: style({ flex: '1 1 0', minHeight: 0 }, 'response-pane-editor'),

  json: style(
    { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
    'response-pane-json',
  ),

  jsonHead: style(
    {
      gap: vars.space[3.5],
      minHeight: '2.25rem',
      padding: `0 ${vars.space[3.5]}`,
    },
    'response-pane-json-head',
  ),

  jsonSize: style(
    { ...typography.help, flex: 'none', color: vars.text.tertiary },
    'response-pane-json-size',
  ),

  jsonEditor: style({ flex: '1 1 0', minHeight: 0 }, 'response-pane-json-editor'),

  // Under the view, so it stays put while the tables scroll.
  find: style(
    {
      flex: 'none',
      padding: `${vars.space[2]} ${vars.space[3.5]}`,
      background: vars.bg.inset,
      borderTop: `1px solid ${vars.border.subtle}`,
    },
    'response-pane-find',
  ),

  sectionEmpty: style(
    {
      ...typography.help,
      padding: `${vars.space[2.5]} ${vars.space[3.5]}`,
      color: vars.text.tertiary,
    },
    'response-pane-section-empty',
  ),

  actions: style(
    { display: 'flex', gap: vars.space[3.5], padding: `${vars.space[3]} ${vars.space[3.5]}` },
    'response-pane-actions',
  ),

  skeleton: style(
    {
      gap: vars.space[3.5],
      padding: `1.125rem ${vars.space[3.5]} ${vars.space[3.5]}`,
    },
    'response-pane-skeleton',
  ),
};
