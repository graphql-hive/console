import { useEffect, useState } from 'react';
import { autocompletion } from '@codemirror/autocomplete';
import { EditorState, type Extension } from '@codemirror/state';
import type { Report } from '../sdl-shared/diagnostics';
import { sdlColors } from '../sdl-shared/sdl-theme';
import { useCheckedEditor } from '../sdl-shared/use-checked-editor';
import { SdlChecker } from './check/sdl-checker';
import { completeSdl } from './codemirror/complete';
import { sdlEditing } from './codemirror/edit-field';
import type { SdlEditorLabels } from './sdl-editor.labels';

export type UseSdlEditorExtensionsParams = {
  contextSdl?: string;
  contextLabel?: string;
  label?: string;
  onDiagnostics?: Report;
  labels: SdlEditorLabels;
};

const sdlLanguage = [EditorState.languageData.of(() => [{ commentTokens: { line: '#' } }])];

/** Extensions that make Editor an SDL editor. Stable across renders. */
export const useSdlEditorExtensions = (params: UseSdlEditorExtensionsParams): Extension => {
  // eslint-disable-next-line react/hook-use-state
  const [checker] = useState(() => new SdlChecker(params.contextSdl, params.labels));
  const { handle, extensions } = useCheckedEditor(params, created => ({
    language: [
      sdlLanguage,
      sdlEditing,
      sdlColors,
      autocompletion({
        icons: false,
        override: [
          completeSdl(() => ({
            names: checker.names(),
            label: created.params.contextLabel,
          })),
        ],
      }),
    ],
    check: text => checker.check(text),
    onDestroy: () => checker.stop(),
  }));
  const { contextSdl, labels } = params;

  useEffect(() => {
    if (checker.setContext(contextSdl)) handle.recheck();
  }, [handle, checker, contextSdl]);

  useEffect(() => {
    if (checker.setLabels(labels)) handle.recheck();
  }, [handle, checker, labels]);

  return extensions;
};
