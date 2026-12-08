import { recipe, style, themeContract } from '../../../theme';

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
      gap: themeContract.px[8],
      paddingLeft: themeContract.px[8],
      paddingRight: themeContract.px[8],

      borderBottom: `1px solid ${themeContract.border.subtle}`,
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
        height: themeContract.px[40],
        display: 'flex',
        flex: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: themeContract.px[2],
        paddingLeft: themeContract.px[8],
        paddingRight: themeContract.px[8],
        fontSize: themeContract.px[13],
        border: '1px solid transparent',

        position: 'relative',

        selectors: {
          '&:not([data-active])': {
            color: themeContract.text.secondary,
          },
          '&:not([data-active]):hover': {
            color: themeContract.text.primary,
          },
          '&[data-active]': {
            color: themeContract.text.primary,
          },
          '&[data-active]::after': {
            content: '',
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: themeContract.px[2],
            backgroundColor: themeContract.accent.line,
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
      gap: themeContract.px[2],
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
