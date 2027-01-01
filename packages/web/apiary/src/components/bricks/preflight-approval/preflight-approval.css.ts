import { style, typography, vars } from '../../../theme';

export const preflightApprovalStyles = {
  source: style(
    {
      ...typography.codeSmall,
      maxHeight: '20rem',
      margin: 0,
      padding: vars.space[3],
      overflow: 'auto',
      border: `1px solid ${vars.border.subtle}`,
      borderRadius: vars.radius.md,
      background: vars.bg.inset,
      color: vars.text.primary,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'anywhere',
      selectors: {
        '&:focus-visible': { outline: `2px solid ${vars.focus.ring}`, outlineOffset: -2 },
      },
    },
    'preflight-approval-source',
  ),
};
