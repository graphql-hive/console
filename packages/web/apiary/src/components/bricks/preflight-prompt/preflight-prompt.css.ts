import { style, typography, vars } from '../../../theme';

export const preflightPromptStyles = {
  form: style({ display: 'flex', flexDirection: 'column', gap: vars.space[4] }, 'preflight-prompt'),

  field: style(
    { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: vars.space[1.5] },
    'preflight-prompt-field',
  ),

  label: style({ ...typography.label, color: vars.text.secondary }, 'preflight-prompt-label'),

  actions: style(
    { display: 'flex', justifyContent: 'flex-end', gap: vars.space[2] },
    'preflight-prompt-actions',
  ),
};
