import { style, typography, vars } from '../../../theme';

export const sharedStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '100%',
      height: '2.5rem',
      backgroundColor: vars.bg.surface,
      borderBottom: `1px solid ${vars.border.subtle}`,
      paddingLeft: vars.space[3],
    },
    'document-response-headers-container',
  ),

  left: style(
    {
      paddingRight: vars.space[1.5],
    },
    'document-response-headers-left',
  ),

  title: style({
    ...typography.overline,
    color: vars.text.tertiary,
  }),

  right: style(
    {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      gap: vars.space[2],
      height: '1.5rem',

      paddingRight: vars.space[2],
    },
    'document-response-headers-right',
  ),

  separatorContainer: style({
    height: 'calc(100% - 4px)',
  }),
};
