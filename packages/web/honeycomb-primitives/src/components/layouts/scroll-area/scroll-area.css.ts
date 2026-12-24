import { vars } from '@graphql-hive/design-tokens';
import { style, styleVariants } from '@vanilla-extract/css';
import { focusRing } from '../../../styles/focus';
import { layered } from '../../../styles/layered';
import { transition } from '../../../styles/motion';
import { resetStyles } from '../../../styles/reset.css';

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

const grow = style(layered({ flex: 1 }));

// The Page's scrollers: the padding scrolls with the page, and the size container lets the Rail
// be as tall as the scroller and no taller.
const pageScroller = layered({ containerType: 'size' });
const padding = styleVariants({
  page: [
    pageScroller,
    layered({
      paddingBlockStart: vars.space[2],
      paddingInline: `${vars.space[8]} ${vars.space[10]}`,
    }),
  ],
  pageBare: [
    pageScroller,
    layered({ paddingBlockStart: vars.space[6], paddingInline: vars.space[12] }),
  ],
  pageBareWide: [
    pageScroller,
    layered({ paddingBlockStart: vars.space[2], paddingInline: vars.space[10] }),
  ],
});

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

// The focus ring reaches 4px past a control, and a scrolling element clips it. The viewport
// pads by that much and the root gives it back, so fields flush with the edge keep their ring.
const ringRoom = {
  root: style(layered({ margin: `calc(${vars.space[1]} * -1)` })),
  viewport: style(layered({ padding: vars.space[1] })),
};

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

export const scrollAreaStyles = {
  root,
  fillParent,
  grow,
  padding,
  viewport,
  ringRoom,
  fill,
  scrollbar,
  thumb,
};
