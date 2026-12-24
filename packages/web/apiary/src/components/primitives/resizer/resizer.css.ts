import { recipe, style, vars } from '../../../theme';

export const resizerStyles = {
  container: recipe({
    base: {
      display: 'flex',
      width: '100%',
      height: '100%',
      position: 'relative',
    },
    variants: {
      orientation: {
        horizontal: {
          flexDirection: 'row',
        },
        vertical: {
          flexDirection: 'column',
        },
      },
    },
  }),

  pane: style({
    overflow: 'auto',
    position: 'relative',
    selectors: { '&[hidden]': { display: 'none' } },
  }),

  handle: recipe({
    base: {
      position: 'relative',
      transition: `background-color 0.2s ${vars.motion.ease.authentic}`,
      flexShrink: 0,
      // The handle takes the drag on a touch screen, not the page's scroll.
      touchAction: 'none',

      selectors: {
        '&[hidden]': { display: 'none' },
        '&::after': {
          content: '',
          position: 'absolute',
          zIndex: 1,
          left: '50%',
          top: '50%',
          transform: 'translate3d(-50%, -50%, 0)',
          borderRadius: 8,
          transition: 'background-color .15s ease',
          backgroundColor: 'transparent',
        },

        '&:hover::after': {
          backgroundColor: vars.border.emphasis,
        },

        // The global focus outline would box the whole strip; the pill carries it.
        '&:focus-visible': {
          outline: 'none',
        },

        '&:focus-visible::after': {
          backgroundColor: vars.focus.ring,
        },
      },
    },

    variants: {
      orientation: {
        horizontal: {
          height: '100%',
          width: 12,
          cursor: 'col-resize',

          selectors: {
            '&::after': {
              width: 4,
              height: 110,
            },
          },
        },
        vertical: {
          width: '100%',
          height: 12,
          cursor: 'row-resize',

          selectors: {
            '&::after': {
              height: 4,
              width: 110,
            },
          },
        },
      },
      isDragging: {
        true: {
          selectors: {
            '&::after': {
              backgroundColor: vars.border.emphasis,
            },
          },
        },
        false: {},
      },
    },
  }),
};
