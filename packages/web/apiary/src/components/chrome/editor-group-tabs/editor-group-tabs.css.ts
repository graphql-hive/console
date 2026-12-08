import { style, vars } from '../../../theme';

export const editorGroupTabsStyles = style({
  width: '100%',
  display: 'flex',
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  backgroundColor: vars.bg.surface,
  borderBottom: `1px solid ${vars.border.subtle}`,

  paddingRight: vars.space[3],
  paddingLeft: vars.space[2],
});
