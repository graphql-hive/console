import { useEffect, useState } from 'react';
import { json } from '@codemirror/lang-json';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { Prec, type Extension } from '@codemirror/state';
import { tags } from '@lezer/highlight';
import { vars } from '../../../theme';
import type { Report } from '../sdl-shared/diagnostics';
import { useCheckedEditor } from '../sdl-shared/use-checked-editor';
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

/** The check for the current schema and words. */
class JsonCheck {
  check = createJsonCheck();
  schemaText: string | undefined;
  labels: JsonEditorLabels = defaultJsonEditorLabels;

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

/** Extensions that make Editor a JSON editor. Stable across renders. */
export const useJsonEditorExtensions = (params: UseJsonEditorExtensionsParams): Extension => {
  // eslint-disable-next-line react/hook-use-state
  const [current] = useState(() => {
    const created = new JsonCheck();
    created.setSchema(params.schema, params.labels);
    return created;
  });
  const { handle, extensions } = useCheckedEditor(params, () => ({
    language: [json(), keyColor],
    check: text => current.check(text),
  }));
  const { schema, labels } = params;

  // By content, so a schema written inline does not recheck on every render.
  useEffect(() => {
    if (current.setSchema(schema, labels)) handle.recheck();
  }, [handle, current, schema, labels]);

  return extensions;
};
