import { useEffect } from 'react';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { useInstanceId } from '../state/instance-id';
import { registerShortcut } from './shortcut-bus';
import type { ShortcutId } from './shortcuts';

/**
 * Runs `handler` when its shortcut is pressed within this brick's instance.
 * Call once per brick, at the brick's root, never per row. The root must also
 * spread `useInstanceAttr()` so the bus can route keys to it.
 *
 * The handler is registered through a ref so a re-render does not unregister
 * and re-register it. That would reshuffle the stack the bus uses to decide
 * which registration wins, and would make the winner depend on render order.
 */
export const useShortcut = (
  id: ShortcutId,
  handler: () => void,
  /** Hooks cannot be conditional, so a brick turns a shortcut off here. */
  enabled = true,
) => {
  const instance = useInstanceId();
  const latest = useLatest(handler);

  useEffect(
    () => (enabled ? registerShortcut(instance, id, () => latest.current()) : undefined),
    [instance, id, enabled, latest],
  );
};
