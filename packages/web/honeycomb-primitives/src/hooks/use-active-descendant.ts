import { useId, useState, type KeyboardEvent } from 'react';

export type ActiveDescendantOptions = {
  /** How many stops the arrow keys move through. */
  count: number;
  /** The stop that starts active. */
  initial?: number | (() => number);
  /** Whether Home and End move too. A function decides per key press, for a list under a text field. */
  homeEnd?: boolean | ((event: KeyboardEvent<HTMLElement>) => boolean);
  /** Scrolls the stop the keys move to into view. */
  scroll?: boolean;
};

export type ActiveDescendant = {
  /** The active stop, kept inside the list as it shrinks. `-1` when the list is empty. */
  active: number;
  /** Stable. */
  setActive: (index: number) => void;
  /** The `id` of the element at a stop. */
  optionId: (index: number) => string;
  /** For `aria-activedescendant`. Nothing when the list is empty. */
  activeId: string | undefined;
  /**
   * Moves on the arrow keys, and on Home and End when asked to. Says whether the key was one of
   * them, in which case its default is already prevented. Every other key is the caller's.
   */
  onMoveKey: (event: KeyboardEvent<HTMLElement>) => boolean;
};

/**
 * The highlight of a list whose focus stays somewhere else: on the listbox itself or on a text
 * field over it. The focused element points at the active option with `aria-activedescendant`.
 */
export function useActiveDescendant({
  count,
  initial = 0,
  homeEnd = false,
  scroll = false,
}: ActiveDescendantOptions): ActiveDescendant {
  const id = useId();
  const [index, setIndex] = useState(initial);
  const active = Math.min(index, count - 1);
  const optionId = (at: number) => `${id}-${at}`;

  const onMoveKey = (event: KeyboardEvent<HTMLElement>): boolean => {
    const last = Math.max(count - 1, 0);
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, last),
      ArrowUp: Math.max(active - 1, 0),
      ...((typeof homeEnd === 'function' ? homeEnd(event) : homeEnd) ? { Home: 0, End: last } : {}),
    };
    const move = moves[event.key];
    if (move === undefined) {
      return false;
    }
    event.preventDefault();
    setIndex(move);
    if (scroll) {
      document.getElementById(optionId(move))?.scrollIntoView({ block: 'nearest' });
    }
    return true;
  };

  return {
    active,
    setActive: setIndex,
    optionId,
    activeId: count > 0 ? optionId(active) : undefined,
    onMoveKey,
  };
}
