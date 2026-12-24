import { useEffect } from 'react';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';

const modifiers: Record<string, 'meta' | 'shift' | 'alt' | 'ctrl'> = {
  '⌘': 'meta',
  '⇧': 'shift',
  '⌥': 'alt',
  '⌃': 'ctrl',
};

type KeyPress = Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>;

/**
 * Whether a key press is the shortcut, given as the keycaps that are shown for it: `['⌘', 'K']`,
 * `['?']`. ⌘ also accepts Ctrl, for keyboards without it.
 */
export function matchesShortcut(event: KeyPress, keys: readonly string[]): boolean {
  const wanted = new Set(keys.map(key => modifiers[key]).filter(Boolean));
  const key = keys.find(candidate => !modifiers[candidate]);
  if (!key || event.key.toLowerCase() !== key.toLowerCase()) {
    return false;
  }
  const command = event.metaKey || event.ctrlKey;
  return (
    command === (wanted.has('meta') || wanted.has('ctrl')) &&
    event.altKey === wanted.has('alt') &&
    // A character that needs Shift to type, such as ?, is written without the ⇧ keycap.
    (event.shiftKey === wanted.has('shift') || (key.length === 1 && !/[a-z0-9]/i.test(key)))
  );
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * Whether a key press is this single key, pressed outside a field with nothing held, and not
 * already used by what has focus, such as a menu's type-ahead.
 */
export const isPlainShortcut = (event: KeyboardEvent, key: string): boolean =>
  !event.repeat &&
  !event.defaultPrevented &&
  !typing(event.target) &&
  matchesShortcut(event, [key]);

/** Runs `handler` when the keys are pressed anywhere on the page. A plain key is ignored while typing in a field. */
export function useShortcut(keys: readonly string[] | undefined, handler: () => void): void {
  const latest = useLatest(handler);
  const signature = keys?.join(' ');

  useEffect(() => {
    if (!signature) {
      return;
    }
    const combo = signature.split(' ');
    const plain = !combo.some(key => modifiers[key]);
    const onKeyDown = (event: KeyboardEvent) => {
      const taken = plain && (event.defaultPrevented || typing(event.target));
      if (event.repeat || taken || !matchesShortcut(event, combo)) {
        return;
      }
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [signature, latest]);
}
