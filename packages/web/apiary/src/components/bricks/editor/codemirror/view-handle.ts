import { ViewPlugin, type EditorView } from '@codemirror/view';

/** Keeps `handle.view` on the live view, for code outside CodeMirror. `onDestroy` runs as it goes. */
export const viewHandle = (handle: { view: EditorView | null }, onDestroy?: () => void) =>
  ViewPlugin.define(view => {
    handle.view = view;
    return {
      destroy: () => {
        onDestroy?.();
        handle.view = null;
      },
    };
  });
