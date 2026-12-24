import { Facet } from '@codemirror/state';
import { defaultEditorLabels, type EditorLabels } from '../editor.labels';

/** Editor's strings, for what extensions draw outside React. Editor provides them. */
export const editorLabels = Facet.define<EditorLabels, EditorLabels>({
  combine: values => values[0] ?? defaultEditorLabels,
});
