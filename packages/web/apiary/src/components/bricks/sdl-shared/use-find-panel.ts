import { useState } from 'react';
import type { EditorView } from '@codemirror/view';
import { findExtensions, FindStore } from './find';

/** The open find panel, for the find bar to render into. */
export type FindPanel = { view: EditorView; dom: HTMLElement; store: FindStore };

/**
 * CodeMirror's search for one editor, and its panel once it opens. `extension` and `store` are
 * stable across renders. With `startOpen` off the panel waits for `openSearchPanel`.
 */
export const useFindPanel = ({ startOpen = true }: { startOpen?: boolean } = {}) => {
  const [panel, setPanel] = useState<FindPanel | null>(null);
  // eslint-disable-next-line react/hook-use-state
  const [{ store, extension }] = useState(() => {
    const found = new FindStore();
    return {
      store: found,
      extension: findExtensions(
        found,
        opened => setPanel(opened ? { ...opened, store: found } : null),
        { startOpen },
      ),
    };
  });
  return { panel, store, extension };
};
