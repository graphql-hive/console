import {
  useCallback,
  useEffect,
  useRef,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useLatest } from './use-latest';

/** What a drag keeps between pointer events, outside React's state. */
export type DragSession<Data> = {
  /** What the caller is dragging, and anything it keeps for the length of the drag. */
  data: Data;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  /** The pointer has gone past the slop, so this is a drag and not a click. */
  lifted: boolean;
  scroller?: HTMLElement | Window;
  frame?: number;
};

/** A drop, Escape with the button still down, or anything else that calls the drag off. */
export type DragEnd = 'drop' | 'escape' | 'cancel';

export type DragSessionOptions<Data> = {
  /** Within this many px of the scroller's top or bottom edge, a drag scrolls it. */
  edge: number;
  /** A press becomes a drag once the pointer has gone this far. */
  slop?: number;
  /**
   * The press became a drag. Return what the drag scrolls near its edges, nothing for a drag that
   * scrolls nothing, or `false` when there is nothing to lift yet, to try again on the next move.
   */
  onLift: (session: DragSession<Data>) => HTMLElement | Window | undefined | false;
  /** The pointer moved, or the page scrolled under it, after the lift. */
  onMove: (session: DragSession<Data>) => void;
  /** The press is over, lifted or not. */
  onEnd: (session: DragSession<Data>, how: DragEnd) => void;
  /** Every pointer release, before `onEnd`: with the session it ends, or with nothing. */
  onPointerUp?: (session: DragSession<Data> | undefined) => void;
};

export type DragSessionControls<Data> = {
  /** The press or drag under way. Read it in a handler or an effect, never during render. */
  session: MutableRefObject<DragSession<Data> | undefined>;
  /** From `onPointerDown`. Says whether the press was taken. Stable. */
  begin: (event: ReactPointerEvent<HTMLElement>, data: Data) => boolean;
  /** Calls the press or drag off. Stable. */
  cancel: () => void;
};

/**
 * A drag by pointer: the press, the slop before it lifts, the scroll near an edge, and every way
 * it ends. What is lifted, where it may land and how that is drawn stay with the caller.
 */
export function useDragSession<Data>(options: DragSessionOptions<Data>): DragSessionControls<Data> {
  const session = useRef<DragSession<Data> | undefined>(undefined);
  // The window's listeners are added once, so they reach the callbacks of the current render here.
  const latest = useLatest(options);
  const end = useRef<(how: DragEnd) => void>(() => {});

  useEffect(() => {
    const finish = (how: DragEnd) => {
      const current = session.current;
      if (!current) {
        return;
      }
      session.current = undefined;
      if (current.frame !== undefined) {
        cancelAnimationFrame(current.frame);
      }
      latest.current.onEnd(current, how);
    };
    end.current = finish;

    const scrollNearEdge = () => {
      const current = session.current;
      if (!current?.lifted) {
        return;
      }
      const { scroller } = current;
      if (scroller) {
        const { edge } = latest.current;
        const box =
          scroller instanceof HTMLElement
            ? scroller.getBoundingClientRect()
            : { top: 0, bottom: window.innerHeight };
        const over =
          Math.max(0, box.top + edge - current.y) - Math.max(0, current.y - (box.bottom - edge));
        if (over !== 0) {
          scroller.scrollBy(0, -Math.sign(over) * Math.ceil(Math.min(Math.abs(over), edge) / 4));
          latest.current.onMove(current);
        }
      }
      current.frame = requestAnimationFrame(scrollNearEdge);
    };

    const onPointerMove = (event: PointerEvent) => {
      const current = session.current;
      if (!current || event.pointerId !== current.pointerId) {
        return;
      }
      current.x = event.clientX;
      current.y = event.clientY;
      if (current.lifted) {
        latest.current.onMove(current);
        return;
      }
      const { slop = 4 } = latest.current;
      if (Math.hypot(current.x - current.startX, current.y - current.startY) < slop) {
        return;
      }
      current.lifted = true;
      const scroller = latest.current.onLift(current);
      if (scroller === false) {
        current.lifted = false;
        return;
      }
      current.scroller = scroller;
      current.frame = requestAnimationFrame(scrollNearEdge);
    };
    const onPointerUp = (event: PointerEvent) => {
      const current = session.current;
      const ours = current && event.pointerId === current.pointerId;
      latest.current.onPointerUp?.(ours ? current : undefined);
      if (ours) {
        finish('drop');
      }
    };
    const onPointerCancel = (event: PointerEvent) => {
      if (event.pointerId === session.current?.pointerId) {
        finish('cancel');
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && session.current?.lifted) {
        event.preventDefault();
        event.stopPropagation();
        finish('escape');
      }
    };
    const onScroll = () => {
      if (session.current?.lifted) {
        latest.current.onMove(session.current);
      }
    };
    const onBlur = () => finish('cancel');
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('blur', onBlur);
      finish('cancel');
    };
  }, [latest]);

  const begin = useCallback((event: ReactPointerEvent<HTMLElement>, data: Data): boolean => {
    // The main button of a mouse, a finger or a pen. Control-click on a Mac opens a menu.
    if (event.button !== 0 || event.ctrlKey || !event.isPrimary || session.current) {
      return false;
    }
    session.current = {
      data,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      lifted: false,
    };
    return true;
  }, []);

  const cancel = useCallback(() => end.current('cancel'), []);

  return { session, begin, cancel };
}
