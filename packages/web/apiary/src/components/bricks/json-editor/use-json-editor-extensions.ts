import { useEffect, useState } from 'react';
import { json } from '@codemirror/lang-json';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Prec, type Extension } from '@codemirror/state';
import { EditorView, ViewPlugin } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { vars } from '../../../theme';
import { codeEditorTheme } from '../sdl-shared/code-editor-theme';
import { diagnostics, recheck, type Report } from '../sdl-shared/diagnostics';
import { createJsonCheck, type JsonSchema } from './diagnose-json';
import { defaultJsonEditorLabels, type JsonEditorLabels } from './json-editor.labels';

export type UseJsonEditorExtensionsParams = {
  schema?: JsonSchema | boolean;
  label?: string;
  onDiagnostics?: Report;
  labels: JsonEditorLabels;
};

// Other languages here color property names as text.
const keyColor = Prec.high(
  syntaxHighlighting(
    HighlightStyle.define([{ tag: tags.propertyName, color: vars.syntax.function }]),
  ),
);

/** Latest props and the live view, held outside React's render data. */
class Handlers {
  view: EditorView | null = null;
  check = createJsonCheck();
  schemaText: string | undefined;
  labels: JsonEditorLabels = defaultJsonEditorLabels;
  label?: string;
  onDiagnostics?: Report;

  update({ label, onDiagnostics }: UseJsonEditorExtensionsParams) {
    this.label = label;
    this.onDiagnostics = onDiagnostics;
  }

  /** Returns whether the schema is a different one, by content, or the words changed. */
  setSchema(schema: JsonSchema | boolean | undefined, labels: JsonEditorLabels) {
    const text = JSON.stringify(schema);
    const keys = Object.keys(labels) as (keyof JsonEditorLabels)[];
    const sameLabels = keys.every(key => labels[key] === this.labels[key]);
    if (text === this.schemaText && sameLabels) return false;
    this.schemaText = text;
    this.labels = labels;
    this.check = createJsonCheck(schema, labels);
    return true;
  }
}

const createHandlers = (params: UseJsonEditorExtensionsParams) => {
  const handlers = new Handlers();
  handlers.update(params);
  handlers.setSchema(params.schema, params.labels);

  const extensions: Extension = [
    json(),
    keyColor,
    codeEditorTheme,
    diagnostics(
      text => handlers.check(text),
      (found, text) => handlers.onDiagnostics?.(found, text),
    ),
    EditorView.contentAttributes.of(
      (): Record<string, string> =>
        handlers.label === undefined ? {} : { 'aria-label': handlers.label },
    ),
    ViewPlugin.define(view => {
      handlers.view = view;
      return {
        destroy: () => {
          handlers.view = null;
        },
      };
    }),
  ];

  return { handlers, extensions };
};

/** Extensions that make Editor a JSON editor. Stable across renders. */
export const useJsonEditorExtensions = (params: UseJsonEditorExtensionsParams): Extension => {
  // eslint-disable-next-line react/hook-use-state
  const [{ handlers, extensions }] = useState(() => createHandlers(params));
  const { schema, labels } = params;

  useEffect(() => {
    handlers.update(params);
  });

  // By content, so a schema written inline does not recheck on every render.
  useEffect(() => {
    if (!handlers.setSchema(schema, labels)) return;
    handlers.view?.dispatch({ effects: recheck.of(null) });
  }, [handlers, schema, labels]);

  return extensions;
};
