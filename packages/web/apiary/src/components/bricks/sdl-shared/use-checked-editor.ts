import { useInsertionEffect, useState } from 'react';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { viewHandle } from '../editor/codemirror/view-handle';
import { codeEditorTheme } from './code-editor-theme';
import { diagnostics, recheck, type Check, type Report } from './diagnostics';

export type CheckedEditorParams = {
  /** Names the editor for assistive technology. */
  label?: string;
  onDiagnostics?: Report;
};

/** The latest props and the live view, held outside React's render data. */
export class CheckedEditorHandle<P extends CheckedEditorParams> {
  view: EditorView | null = null;
  params: P;

  constructor(params: P) {
    this.params = params;
  }

  /** What the check depends on changed, so run it again. */
  recheck() {
    this.view?.dispatch({ effects: recheck.of(null) });
  }
}

/**
 * Extensions for an editor that checks its own text, such as SDL or JSON: the check, its problems
 * under their lines, a label and the live view. `setup` adds the language and says how to check.
 * Stable across renders.
 */
export const useCheckedEditor = <P extends CheckedEditorParams>(
  params: P,
  setup: (handle: CheckedEditorHandle<P>) => {
    language: Extension;
    check: Check;
    onDestroy?: () => void;
  },
) => {
  // eslint-disable-next-line react/hook-use-state
  const [{ handle, extensions }] = useState(() => {
    const created = new CheckedEditorHandle(params);
    const { language, check, onDestroy } = setup(created);
    const all: Extension = [
      language,
      codeEditorTheme,
      diagnostics(check, (found, text) => created.params.onDiagnostics?.(found, text)),
      EditorView.contentAttributes.of(
        (): Record<string, string> =>
          created.params.label === undefined ? {} : { 'aria-label': created.params.label },
      ),
      viewHandle(created, onDestroy),
    ];
    return { handle: created, extensions: all };
  });

  useInsertionEffect(() => {
    handle.params = params;
  });

  return { handle, extensions };
};
