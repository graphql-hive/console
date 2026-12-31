import { useLayoutEffect, useState, type RefObject } from 'react';

type Rect = { left: number; top: number; width: number; height: number };

/**
 * Where the child matching `selector` sits inside `container`, kept up to date as the selection
 * or the sizes change. Null until something matches, so a thumb is only drawn once it has a place.
 */
export function useActiveRect(
  container: RefObject<HTMLElement | null>,
  selector: string,
): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) {
      return;
    }

    const measure = () => {
      const el = root.querySelector<HTMLElement>(selector);
      const next = el
        ? { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight }
        : null;
      setRect(prev =>
        prev &&
        next &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    measure();

    // The selection can change without this component rendering (an uncontrolled control), and
    // sizes change when fonts load or labels do.
    const mutations = new MutationObserver(measure);
    mutations.observe(root, { attributes: true, subtree: true, childList: true });
    const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resizes?.observe(root);
    for (const child of root.children) {
      resizes?.observe(child);
    }

    return () => {
      mutations.disconnect();
      resizes?.disconnect();
    };
  }, [container, selector]);

  return rect;
}
