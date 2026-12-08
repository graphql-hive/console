import { vars } from '@graphql-hive/design-tokens';
import { focusRing } from '@graphql-hive/honeycomb-primitives/styles/focus';
import { layered } from '@graphql-hive/honeycomb-primitives/styles/layered';
import { transition } from '@graphql-hive/honeycomb-primitives/styles/motion';
import { resetStyles } from '@graphql-hive/honeycomb-primitives/styles/reset.css';
import { style } from '@vanilla-extract/css';

const root = style([
  resetStyles.box,
  layered({
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    minHeight: 0,
  }),
]);

const fillParent = style(layered({ height: '100%' }));

const viewport = style([
  resetStyles.box,
  layered({
    ...focusRing,
    flex: '1 1 auto',
    minHeight: 0,
    overscrollBehavior: 'contain',
    selectors: { ...focusRing.selectors },
  }),
]);

const fill = style(layered({ display: 'flex', flexDirection: 'column', minHeight: '100%' }));

const scrollbar = style([
  resetStyles.box,
  layered({
    ...transition('opacity'),
    position: 'absolute',
    zIndex: 2,
    display: 'flex',
    padding: vars.space[0.5],
    opacity: 0,
    touchAction: 'none',
    userSelect: 'none',
    selectors: {
      '&[data-orientation="vertical"]': {
        insetBlock: 0,
        insetInlineEnd: 0,
        width: vars.space[2.5],
        justifyContent: 'center',
      },
      '&[data-orientation="horizontal"]': {
        insetInline: 0,
        insetBlockEnd: 0,
        height: vars.space[2.5],
        alignItems: 'center',
      },
      '&[data-scrolling], &:hover': { opacity: 1 },
    },
  }),
]);

const thumb = style([
  resetStyles.box,
  layered({
    ...transition('background-color'),
    borderRadius: vars.radius.full,
    background: vars.border.strong,
    selectors: {
      '&[data-orientation="vertical"]': { width: '100%' },
      '&[data-orientation="horizontal"]': { height: '100%' },
      '&:hover, &:active': { background: vars.text.tertiary },
    },
  }),
]);

export const scrollAreaStyles = { root, fillParent, viewport, fill, scrollbar, thumb };
