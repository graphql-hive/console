import type { ReactElement, ReactNode, Ref } from 'react';
import { ScrollArea as Base } from '@base-ui/react/scroll-area';
import { scrollAreaStyles } from './scroll-area.css';

type ScrollerProps = {
  children: ReactNode;
  /** Sizes the area in its parent. */
  className?: string;
  /** For padding that should scroll with the content, on the element that scrolls. */
  viewportClassName?: string;
  /** Makes the content at least as tall as the area, so a spacer inside can push to the bottom. */
  fill?: boolean;
  /** Off when what is inside takes focus itself, so the area adds no stop of its own. */
  focusable?: boolean;
  /** Keeps the focus ring of a control flush with the area's edge from being clipped. */
  ringRoom?: boolean;
  maxHeight?: number;
  label?: string;
  viewportRef?: Ref<HTMLDivElement>;
  /** Names the element that scrolls for a router's scroll restoration. */
  scrollId?: string;
  /** The page layout this is the root of, which the `Shell` reads. */
  pageLayout?: string;
};

/**
 * The scrolling region honeycomb's own components are built on. Not in the package's index:
 * honeycomb imports it from `@graphql-hive/honeycomb-primitives/scroller`.
 */
export function Scroller({
  children,
  className,
  viewportClassName,
  fill = false,
  focusable = true,
  ringRoom = false,
  maxHeight,
  label,
  viewportRef,
  scrollId,
  pageLayout,
}: ScrollerProps): ReactElement {
  return (
    <Base.Root
      data-hc-page={pageLayout}
      className={[scrollAreaStyles.root, ringRoom && scrollAreaStyles.ringRoom.root, className]
        .filter(Boolean)
        .join(' ')}
      style={maxHeight === undefined ? undefined : { maxHeight: `${maxHeight / 16}rem` }}
    >
      <Base.Viewport
        ref={viewportRef}
        aria-label={label}
        role={label ? 'region' : undefined}
        data-scroll-restoration-id={scrollId}
        className={[
          scrollAreaStyles.viewport,
          ringRoom && scrollAreaStyles.ringRoom.viewport,
          viewportClassName,
        ]
          .filter(Boolean)
          .join(' ')}
        {...(focusable ? {} : { tabIndex: -1 })}
      >
        {/* Base UI sets a fit-content minimum, which stops rows inside from truncating. */}
        <Base.Content className={fill ? scrollAreaStyles.fill : undefined} style={{ minWidth: 0 }}>
          {children}
        </Base.Content>
      </Base.Viewport>
      <Base.Scrollbar orientation="vertical" className={scrollAreaStyles.scrollbar}>
        <Base.Thumb className={scrollAreaStyles.thumb} />
      </Base.Scrollbar>
      <Base.Scrollbar orientation="horizontal" className={scrollAreaStyles.scrollbar}>
        <Base.Thumb className={scrollAreaStyles.thumb} />
      </Base.Scrollbar>
      <Base.Corner />
    </Base.Root>
  );
}

export type ScrollAreaProps = {
  children: ReactNode;
  /** In px. The content scrolls once it is taller. Without it the area fills its parent's height. */
  maxHeight?: number;
  /** Names the scrolling region for assistive technology. */
  label?: string;
  /** Reaches the element that scrolls, to read or set its position. */
  viewportRef?: Ref<HTMLDivElement>;
};

/**
 * Anything that scrolls: the browser does the scrolling, honeycomb draws the bar. The bar shows
 * while the area is scrolling or the pointer is on the bar, and takes no room from the content.
 */
export function ScrollArea({
  children,
  maxHeight,
  label,
  viewportRef,
}: ScrollAreaProps): ReactElement {
  return (
    <Scroller
      className={maxHeight === undefined ? scrollAreaStyles.fillParent : undefined}
      maxHeight={maxHeight}
      label={label}
      viewportRef={viewportRef}
    >
      {children}
    </Scroller>
  );
}
