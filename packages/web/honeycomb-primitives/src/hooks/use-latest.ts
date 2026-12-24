import { useInsertionEffect, useRef, type MutableRefObject } from 'react';

/**
 * A ref that always holds the value of the last render, for a listener or an effect that is set up
 * once and has to call the newest handler. Read `.current` in the listener, never during render.
 */
export function useLatest<Value>(value: Value): MutableRefObject<Value> {
  const latest = useRef(value);
  // Before every layout and passive effect, so no effect in the same commit reads the old value.
  useInsertionEffect(() => {
    latest.current = value;
  });
  return latest;
}
