/** Where what the visitor changed is kept between visits: one text, or nothing. */
export type Store = {
  read(): string | null;
  write(text: string | null): void;
  /** Calls back when someone else wrote, such as the same page open in another tab. Returns the way to stop. */
  watch?(changed: () => void): () => void;
};

/** Keeps it for as long as the page lives. For specs, and for a preview that should forget. */
export function memoryStore(): Store {
  let held: string | null = null;
  return {
    read: () => held,
    write: text => {
      held = text;
    },
  };
}

/**
 * Keeps it in the browser's localStorage under one key. A browser that refuses (private mode, a
 * full quota, no window at all) keeps nothing, and the session goes on without it.
 */
export function browserStore(key = 'nectar'): Store {
  const storage = () => {
    try {
      // Only in a page: Node has a localStorage of its own that warns when it is touched.
      return typeof document === 'undefined' ? null : (globalThis.localStorage ?? null);
    } catch {
      return null;
    }
  };
  return {
    read() {
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    write(text) {
      try {
        if (text === null) {
          storage()?.removeItem(key);
        } else {
          storage()?.setItem(key, text);
        }
      } catch {
        // Nothing to do: the change still holds for this session.
      }
    },
    watch(changed) {
      if (typeof window === 'undefined') {
        return () => {};
      }
      // The browser tells every other page of the site, never the one that wrote.
      const heard = (event: StorageEvent) => {
        if (event.key === key || event.key === null) {
          changed();
        }
      };
      window.addEventListener('storage', heard);
      return () => window.removeEventListener('storage', heard);
    },
  };
}

/** One mutation the visitor made, with who they were viewing as when they made it. */
export type Change = { as: string; document: string; variables?: unknown };

type Kept = { base: string; saved: number; changes: Change[] };

/** How long changes are kept after the last one. */
export const keptDays = 7;
const day = 86_400_000;

/** The changes kept for this world, oldest first. None when they are for another world or too old. */
export function readChanges(store: Store, base: string, now: Date): Change[] {
  try {
    const kept = JSON.parse(store.read() ?? 'null') as Kept | null;
    if (
      kept &&
      kept.base === base &&
      Array.isArray(kept.changes) &&
      now.getTime() - kept.saved < keptDays * day
    ) {
      return kept.changes;
    }
  } catch {
    // Text nectar did not write: start clean.
  }
  return [];
}

export function writeChanges(store: Store, base: string, now: Date, changes: Change[]): void {
  store.write(
    changes.length > 0
      ? JSON.stringify({ base, saved: now.getTime(), changes } satisfies Kept)
      : null,
  );
}
