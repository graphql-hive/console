import { useRef, type FocusEvent, type KeyboardEvent } from 'react';

/**
 * The keys of a name edited in place: Enter or leaving the field keeps the trimmed text, Escape
 * gives the edit up. `onDone` is called once, with the text or with nothing. Spread the result on
 * the field's input.
 */
export function useInlineRename(onDone: (name: string | undefined) => void): {
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
} {
  const done = useRef(false);

  // Enter is followed by a blur as the field goes away, which must not finish a second time.
  const finish = (name: string | undefined) => {
    if (done.current) {
      return;
    }
    done.current = true;
    onDone(name);
  };

  return {
    onBlur: event => finish(event.currentTarget.value.trim()),
    onKeyDown: event => {
      // Lists around the field move on arrow keys, which here move the caret.
      event.stopPropagation();
      if (event.key === 'Enter') {
        finish(event.currentTarget.value.trim());
      } else if (event.key === 'Escape') {
        finish(undefined);
      }
    },
  };
}
