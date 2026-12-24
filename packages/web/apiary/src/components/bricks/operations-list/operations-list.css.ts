import { style, typography, vars } from '../../../theme';

export const operationsListStyles = {
  container: style(
    {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      minWidth: 0,
    },
    'operations-list',
  ),

  groups: style(
    {
      display: 'flex',
      flexDirection: 'column',
      gap: '1px',
      minHeight: 0,
      paddingInline: vars.space[1.5],
      overflow: 'auto',
    },
    'operations-list-groups',
  ),

  foot: style(
    {
      ...typography.help,
      display: 'flex',
      flex: 'none',
      flexWrap: 'wrap',
      alignItems: 'baseline',
      gap: `${vars.space[1]} ${vars.space[3]}`,
      marginBlockStart: vars.space[1],
      marginInline: vars.space[1.5],
      padding: vars.space[2],
      borderBlockStart: `1px solid ${vars.border.subtle}`,
      color: vars.text.tertiary,
    },
    'operations-list-foot',
  ),

  search: style(
    {
      flex: 'none',
      padding: `${vars.space[1]} ${vars.space[1.5]} 0`,
      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'operations-list-search',
  ),

  section: style(
    // The head brings a menu row's inset, which is a touch more than a row here has.
    {
      paddingBlockStart: vars.space[1],
      marginInline: `calc(${vars.space[2]} - ${vars.space[2.5]})`,
    },
    'operations-list-section',
  ),

  message: style(
    { ...typography.bodyDense, padding: vars.space[2], color: vars.text.secondary },
    'operations-list-message',
  ),
};
