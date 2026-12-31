import {
  useEffect,
  type PointerEventHandler,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { chartStyles } from './chart.css';

export type ChartTooltip = {
  /** The left edge of what the tooltip points at, in px from the chart's left. */
  x: number;
  y: number;
  /** How wide the thing it points at is. 0 for a point. */
  width?: number;
  /** The space between the two. */
  gap: number;
  /** Puts the tooltip on the left, for a point near the right edge. */
  flip: boolean;
  content: ReactNode;
};

export type ChartFrameProps = {
  /** Names the chart for assistive technology. */
  label: string;
  /** From `useWidth`: the frame is what gets measured, and `width` is the result. */
  frameRef: RefObject<HTMLDivElement>;
  width: number;
  /** The drawing's height in px. */
  height: number;
  /** The least height of a frame that takes the height its container has to spare. */
  fillFrom?: number;
  /** The active point in words, read out as it changes. Empty when there is none. */
  readout: string;
  tooltip?: ChartTooltip;
  /** A key pressed while the chart has focus. Return true when it was used. */
  onKey: (key: string) => boolean;
  /** Focus or the pointer left: clear the active point. */
  onLeave: () => void;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  /** Called once the chart has a width and has drawn. */
  onReady?: () => void;
  /** The SVG's contents. */
  children: ReactNode;
};

/**
 * What every chart shares: it takes focus so its points can be read with the
 * arrow keys, reads the active point out, and places the tooltip.
 */
export function ChartFrame({
  label,
  frameRef,
  width,
  height,
  fillFrom,
  readout,
  tooltip,
  onKey,
  onLeave,
  onPointerMove,
  onReady,
  children,
}: ChartFrameProps): ReactElement {
  const measured = width > 0;

  const ready = useLatest(onReady);
  useEffect(() => {
    if (measured) {
      const frame = requestAnimationFrame(() => ready.current?.());
      return () => cancelAnimationFrame(frame);
    }
  }, [measured, ready]);

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move the active point
    <div
      ref={frameRef}
      role="group"
      aria-label={label}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the chart takes focus so its points can be read by keyboard
      tabIndex={0}
      className={
        fillFrom === undefined ? chartStyles.frame : `${chartStyles.frame} ${chartStyles.fill}`
      }
      style={fillFrom === undefined ? undefined : { minHeight: fillFrom }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          onLeave();
        } else if (onKey(event.key)) {
          event.preventDefault();
        }
      }}
      onBlur={onLeave}
    >
      <svg
        width={width}
        height={height}
        className={
          fillFrom === undefined ? chartStyles.svg : `${chartStyles.svg} ${chartStyles.fillSvg}`
        }
        aria-hidden
        onPointerMove={onPointerMove}
        onPointerLeave={onLeave}
      >
        {measured ? children : null}
      </svg>
      {tooltip ? (
        <div
          className={chartStyles.tooltip}
          style={{
            transform: tooltip.flip
              ? `translate(${tooltip.x - tooltip.gap}px, ${tooltip.y}px) translateX(-100%)`
              : `translate(${tooltip.x + (tooltip.width ?? 0) + tooltip.gap}px, ${tooltip.y}px)`,
          }}
        >
          {tooltip.content}
        </div>
      ) : null}
      <span aria-live="polite" className={chartStyles.visuallyHidden}>
        {readout}
      </span>
    </div>
  );
}
