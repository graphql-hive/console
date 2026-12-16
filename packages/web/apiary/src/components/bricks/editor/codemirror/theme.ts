import { EditorView } from '@codemirror/view';
import { typography, vars } from '../../../../theme';
import { EDITOR_RING } from '../editor-ring';

/**
 * The editor's chrome theme (gutters, selection, caret, active line,
 * autocomplete popup). Colors are design-tokens `var(--hc-*)` references, so the
 * same theme object follows light and dark by itself. The `dark` flag only tunes
 * CodeMirror's own built-in defaults (e.g. selection contrast).
 */
export const editorTheme = (dark: boolean) =>
  EditorView.theme(
    {
      '&': {
        height: '100%',
        ...typography.code,
        color: vars.text.primary,
        backgroundColor: vars.bg.surface,
      },
      '.cm-content': {
        fontFamily: vars.font.mono,
        caretColor: vars.accent.line,
      },
      '.cm-scroller': {
        fontFamily: vars.font.mono,
        lineHeight: typography.code.lineHeight,
      },
      '&.cm-focused': {
        outline: 'none',
      },
      // The ring is inside the edge, since most placements clip what is outside it. A placement
      // that draws its own ring around the editor sets the variable to transparent.
      '&:has(.cm-content:focus-visible)': {
        outline: `2px solid var(${EDITOR_RING}, ${vars.focus.ring})`,
        outlineOffset: '-2px',
      },
      '&.cm-focused .cm-cursor': {
        borderLeftColor: vars.accent.line,
      },
      '.cm-gutters': {
        fontSize: typography.codeSmall.fontSize,
        color: vars.text.tertiary,
        backgroundColor: vars.bg.surface,
        border: 'none',
      },
      '.cm-activeLine': {
        backgroundColor: vars.bg.hover,
      },
      '.cm-activeLineGutter': {
        color: vars.text.primary,
        backgroundColor: vars.bg.hover,
      },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: vars.fill.neutral,
      },
      '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
        outline: `1px solid ${vars.border.emphasis}`,
        backgroundColor: 'transparent',
      },
      // Autocomplete / hover tooltip popup
      '.cm-tooltip': {
        color: vars.text.primary,
        backgroundColor: vars.bg.raised,
        border: 'none',
        borderRadius: vars.radius.md,
        boxShadow: vars.shadow.popover,
      },
      '.cm-tooltip-autocomplete > ul': {
        borderRadius: vars.radius.md,
      },
      '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
        color: vars.text.primary,
        backgroundColor: vars.bg.selected,
        boxShadow: `inset 0 0 0 1px ${vars.accent.selectedEdge}`,
      },
      '.cm-graphql-hover': {
        padding: vars.space[2],
        maxWidth: '24rem',
        whiteSpace: 'pre-wrap',
        fontFamily: vars.font.mono,
      },
      // De-emphasize operations the cursor is not inside.
      '.cm-apiary-dimmed': {
        opacity: 0.4,
      },
    },
    { dark },
  );

const plainTheme = EditorView.theme({
  '.cm-gutters': { display: 'none' },
  // Doubled up to win over the editor theme's active line.
  '&.cm-editor .cm-activeLine': { backgroundColor: 'transparent' },
  '.cm-content': { padding: 0 },
  '.cm-line': { padding: 0 },
});

/** Just the text: no gutters, no active line, no padding of its own, and long lines wrap. */
export const plain = [plainTheme, EditorView.lineWrapping];

const numberedTheme = EditorView.theme({
  '.cm-foldGutter': { display: 'none' },
  '.cm-gutters': { backgroundColor: 'transparent' },
  // Doubled up to win over the editor theme's active line.
  '&.cm-editor .cm-activeLine': { backgroundColor: 'transparent' },
  '&.cm-editor .cm-activeLineGutter': {
    color: vars.text.tertiary,
    backgroundColor: 'transparent',
  },
  '.cm-content': { padding: 0 },
  '.cm-line': { padding: `0 ${vars.space[3.5]} 0 ${vars.space[3]}` },
  '.cm-lineNumbers .cm-gutterElement': { minWidth: '2.5rem', padding: 0 },
  // The SDL viewer's row.
  '.cm-line, .cm-gutterElement': { lineHeight: '26px' },
});

/** The plain text with its line numbers kept, on the SDL viewer's rows. */
export const plainNumbered = [numberedTheme, EditorView.lineWrapping];
