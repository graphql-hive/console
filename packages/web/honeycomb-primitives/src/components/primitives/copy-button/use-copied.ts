import { useCallback, useEffect, useState } from 'react';

/**
 * Which thing was just copied, for the moment a copy control shows a check. `markCopied` starts
 * the moment; it ends by itself after `duration`, or at once with `clear`. With no key, `true`.
 */
export function useCopied<Key = true>(
  duration = 2000,
): [copied: Key | undefined, markCopied: (key: Key) => void, clear: () => void] {
  const [copied, setCopied] = useState<Key>();

  useEffect(() => {
    if (copied === undefined) {
      return;
    }
    const timer = setTimeout(() => setCopied(undefined), duration);
    return () => clearTimeout(timer);
  }, [copied, duration]);

  const markCopied = useCallback((key: Key) => setCopied(() => key), []);
  const clear = useCallback(() => setCopied(undefined), []);
  return [copied, markCopied, clear];
}
