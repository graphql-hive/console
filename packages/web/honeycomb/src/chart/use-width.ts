import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/** The element's width in px, kept up to date as it resizes. 0 until it has been measured. */
export function useWidth<Element extends HTMLElement>(): [RefObject<Element>, number] {
  const element = useRef<Element>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const node = element.current;
    if (!node) {
      return;
    }
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [element, width];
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

  return [element, size.width, size.height];
}
