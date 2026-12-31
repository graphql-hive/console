import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLabels } from '../../../labels/use-labels';
import type { RecipeVariants } from '../../../theme';
import { scope } from '../../../theme/scope';
import type { ResizerLabels } from './resizer.labels';
import { resizerStyles } from './resizer.css';

const KEYBOARD_STEP = 2;
const WHOLE = { width: '100%', height: '100%' };

export type ResizerProps = {
  orientation: Pick<
    NonNullable<RecipeVariants<typeof resizerStyles.container>>,
    'orientation'
  >['orientation'];
  firstPane: ReactNode;
  secondPane: ReactNode;
  defaultSizePercent?: number;
  minSizePercent?: number;
  maxSizePercent?: number;
  /**
   * `second` gives the second pane the whole space. The first pane stays mounted and hidden, so
   * what is in it keeps its state, and the handle goes.
   */
  only?: 'second';
  /** Strings for this placement, over the provider's. */
  labels?: Partial<ResizerLabels>;
};

export const Resizer = ({
  orientation,
  firstPane,
  secondPane,
  defaultSizePercent = 50,
  minSizePercent = 10,
  maxSizePercent = 90,
  only,
  labels: own,
}: ResizerProps) => {
  const labels = useLabels('resizer', own);
  const [sizePercent, setSizePercent] = useState(defaultSizePercent);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const currentSizeRef = useRef<number>(defaultSizePercent);
  const frameRef = useRef<number | null>(null);
  // Where a drag started, and what the page's cursor and selection were before it.
  const drag = useRef<{
    position: number;
    size: number;
    containerSize: number;
    cursor: string;
    userSelect: string;
  } | null>(null);

  const updateSize = useCallback((newSizePercent: number) => {
    currentSizeRef.current = newSizePercent;
    setSizePercent(newSizePercent);
  }, []);

  // The handle captures the pointer, so the moves and the release come to it wherever the
  // pointer goes, and nothing is listened to on the document.
  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container || event.button !== 0) return;
    event.preventDefault();
    const rect = container.getBoundingClientRect();
    drag.current = {
      position: orientation === 'horizontal' ? event.clientX : event.clientY,
      size: currentSizeRef.current,
      containerSize: orientation === 'horizontal' ? rect.width : rect.height,
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    document.body.style.cursor = orientation === 'horizontal' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from || from.containerSize === 0) return;
    const position = orientation === 'horizontal' ? event.clientX : event.clientY;
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      const deltaPercent = ((position - from.position) / from.containerSize) * 100;
      updateSize(Math.max(minSizePercent, Math.min(maxSizePercent, from.size + deltaPercent)));
    });
  };

  const endDrag = useCallback(() => {
    const from = drag.current;
    if (!from) return;
    drag.current = null;
    document.body.style.cursor = from.cursor;
    document.body.style.userSelect = from.userSelect;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    setIsDragging(false);
  }, []);

  // A Resizer taken away mid-drag gives the page its cursor back.
  useEffect(() => endDrag, [endDrag]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const decKey = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';
      const incKey = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
      let next: number | null = null;
      if (e.key === decKey) next = currentSizeRef.current - KEYBOARD_STEP;
      else if (e.key === incKey) next = currentSizeRef.current + KEYBOARD_STEP;
      else if (e.key === 'Home') next = minSizePercent;
      else if (e.key === 'End') next = maxSizePercent;
      if (next === null) return;
      e.preventDefault();
      updateSize(Math.max(minSizePercent, Math.min(maxSizePercent, next)));
    },
    [orientation, minSizePercent, maxSizePercent, updateSize],
  );

  const firstPaneStyle = useMemo(
    () =>
      orientation === 'horizontal' ? { width: `${sizePercent}%` } : { height: `${sizePercent}%` },
    [orientation, sizePercent],
  );

  const secondPaneStyle = useMemo(
    () =>
      orientation === 'horizontal'
        ? { width: `${100 - sizePercent}%` }
        : { height: `${100 - sizePercent}%` },
    [orientation, sizePercent],
  );

  return (
    <div {...scope} ref={containerRef} className={resizerStyles.container({ orientation })}>
      <div className={resizerStyles.pane} style={firstPaneStyle} hidden={only === 'second'}>
        {firstPane}
      </div>
      {/* WAI-ARIA window-splitter: focusable separator with keyboard resize. */}
      <div
        hidden={only === 'second'}
        className={resizerStyles.handle({ orientation, isDragging })}
        role="separator"
        aria-orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(sizePercent)}
        aria-valuemin={minSizePercent}
        aria-valuemax={maxSizePercent}
        aria-label={labels.handle}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onKeyDown={handleKeyDown}
      />
      <div className={resizerStyles.pane} style={only === 'second' ? WHOLE : secondPaneStyle}>
        {secondPane}
      </div>
    </div>
  );
};
