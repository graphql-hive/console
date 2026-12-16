import { Facet, type EditorState } from '@codemirror/state';

/**
 * What a view shows about a line outside its text, in words: a diff's added or removed sign, the
 * annotation column. Screen readers skip gutters, so each source also gives the words here.
 */
export const lineNote = Facet.define<(state: EditorState, line: number) => string | undefined>();

/** Every note on a line, in the order the views registered them. */
export const describeLine = (state: EditorState, line: number): string[] =>
  state
    .facet(lineNote)
    .map(note => note(state, line))
    .filter(words => words !== undefined);
