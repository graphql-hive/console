import { style, vars } from '../../../theme';

const panelBase = {
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1.5],
  padding: `${vars.space[1]} ${vars.space[1]} ${vars.space[1.5]}`,
} as const;

export const panelStyles = {
  narrow: style({ ...panelBase, width: 'min(28.75rem, 90vw)' }, 'document-pane-panel'),

  wide: style({ ...panelBase, width: 'min(38.75rem, 90vw)' }, 'document-pane-wide-panel'),
};
