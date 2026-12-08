import { recipe, style, vars } from '../../../theme';

export const tabsStyles = {
  root: style(
    {
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      overflow: 'auto',
    },
    'root',
  ),
  list: style(
    {
      display: 'flex',
      alignItems: 'center',
      flexDirection: 'row',
      gap: vars.space[2],
      paddingLeft: vars.space[2],
      paddingRight: vars.space[2],

      borderBottom: `1px solid ${vars.border.subtle}`,
    },
    'list',
  ),
  content: style(
    {
      overflow: 'auto',
    },
    'content',
  ),
  trigger: recipe(
    {
      base: {
        width: '100%',
        height: '2.5rem',
        display: 'flex',
        flex: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: vars.space[0.5],
        paddingLeft: vars.space[2],
        paddingRight: vars.space[2],
        fontSize: vars.type.control.size,
        border: '1px solid transparent',

        position: 'relative',

        selectors: {
          '&:not([data-active])': {
            color: vars.text.secondary,
          },
          '&:not([data-active]):hover': {
            color: vars.text.primary,
          },
          '&[data-active]': {
            color: vars.text.primary,
          },
          '&[data-active]::after': {
            content: '',
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '0.125rem',
            backgroundColor: vars.accent.line,
          },
        },
      },

      variants: {
        withAction: {
          false: {},
          true: {
            // marginRight: 28,
            paddingRight: 34,
          },
        },
      },
    },
    'trigger',
  ),

  triggerContainer: style(
    {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      gap: vars.space[0.5],
      position: 'relative',
    },
    'trigger-container',
  ),

  triggerAction: style(
    {
      position: 'absolute',
      right: 8,
    },
    'trigger-action',
  ),
};
