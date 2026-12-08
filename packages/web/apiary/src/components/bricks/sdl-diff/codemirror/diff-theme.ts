import { Prec, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { typography, vars } from '../../../../theme';
import { SDL_LINE_HEIGHT } from '../../sdl-shared/sdl-theme';
import { FOLD_ROW_HEIGHT } from './diff-folds';

const theme = EditorView.theme({
  // The diff has its own numbers, and folds runs rather than definitions.
  '.cm-lineNumbers, .cm-foldGutter': { display: 'none !important' },

  '.cm-activeLineGutter': { color: 'inherit' },

  // A selected row keeps its sign, and shows as selected.
  '.cm-sdl-added:not(.cm-sdl-selected)': {
    backgroundColor: vars.diff.addedBg,
  },
  '.cm-sdl-removed:not(.cm-sdl-selected)': {
    backgroundColor: vars.diff.removedBg,
  },
  // CodeMirror draws the selection under the rows, so a tint would hide it.
  '.cm-line.cm-sdl-added, .cm-line.cm-sdl-removed': {
    '& ::selection, &::selection': {
      backgroundColor: `${vars.fill.neutral} !important`,
    },
  },

  '.cm-sdl-diff-cell': {
    display: 'flex',
    justifyContent: 'flex-end',
    height: `${SDL_LINE_HEIGHT}px`,
    paddingInlineStart: vars.space[4],
  },
  '.cm-sdl-diff-sign': {
    width: '1.5rem',
    textAlign: 'center',
    ...typography.code,
    lineHeight: 'inherit',
    color: vars.text.primary,
    // Not part of the code, so it stays out of a copy.
    userSelect: 'none',
  },

  '.cm-sdl-folded, .cm-sdl-folded-gutter': {
    height: `${FOLD_ROW_HEIGHT}px`,
    backgroundColor: vars.bg.inset,
  },
  '.cm-sdl-folded button': {
    display: 'block',
    width: '100%',
    height: '100%',
    paddingInline: vars.space[1.5],
    border: 'none',
    backgroundColor: 'transparent',
    ...typography.bodyDense,
    fontFamily: vars.font.sans,
    color: vars.text.tertiary,
    textAlign: 'start',
    cursor: 'pointer',
  },
  '.cm-sdl-folded button:hover': { color: vars.text.primary },
  '.cm-sdl-folded button:focus-visible': {
    outline: `2px solid ${vars.focus.ring}`,
    outlineOffset: '-2px',
  },
});

/** Row tints, the number gutter and folded runs. Wins over the shared theme. */
export const diffTheme: Extension = Prec.highest(theme);
