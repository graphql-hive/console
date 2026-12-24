import { useDeferredValue, useLayoutEffect, useRef, useState, type RefObject } from 'react';

type Size = { width: number; height: number };

// A chart redraws every mark for a new size. While its container is being resized, by a sidebar
// that slides or a window that is dragged, the redraw gives way to the resize and skips the sizes
// it has no time for. The first measured size is not held back, so a chart is never drawn empty.
const useSettledSize = (size: Size): Size => {
  const deferred = useDeferredValue(size);
  return deferred.width === 0 ? size : deferred;
};

/** The element's width in px, kept up to date as it resizes. 0 until it has been measured. */
export function useWidth<Element extends HTMLElement>(): [RefObject<Element>, number] {
  const element = useRef<Element>(null);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const node = element.current;
    if (!node) {
      return;
    }
    const measure = () =>
      setSize(before =>
        before.width === node.clientWidth ? before : { width: node.clientWidth, height: 0 },
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [element, useSettledSize(size).width];
}

/** The element's width and height in px, kept up to date as it resizes. 0 until measured. */
export function useSize<Element extends HTMLElement>(): [RefObject<Element>, number, number] {
  const element = useRef<Element>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const node = element.current;
    if (!node) {
      return;
    }
    const measure = () =>
      setSize(before =>
        before.width === node.clientWidth && before.height === node.clientHeight
          ? before
          : { width: node.clientWidth, height: node.clientHeight },
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const settled = useSettledSize(size);
  return [element, settled.width, settled.height];
}
