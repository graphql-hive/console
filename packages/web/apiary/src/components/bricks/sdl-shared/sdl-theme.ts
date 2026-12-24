import { Prec, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { typography, vars } from '../../../theme';
import { MESSAGE_ROW_HEIGHT, MESSAGE_WIDTH_VAR } from './message-rows';

/** Fixed row height, so the annotation column lines up with the code. */
export const SDL_LINE_HEIGHT = 26;

const row = `${SDL_LINE_HEIGHT}px`;

const lines = EditorView.theme({
  '.cm-line, .cm-gutterElement': { lineHeight: row },
});

const colors = EditorView.theme({
  // Punctuation is the only text without a token class.
  '.cm-line': { color: vars.syntax.punctuation },
  '.cm-sdl-keyword': { color: vars.syntax.keyword },
  '.cm-sdl-type': { color: vars.syntax.type },
  '.cm-sdl-field, .cm-sdl-argument, .cm-sdl-enumValue': {
    color: vars.text.primary,
  },
  '.cm-sdl-directive': { color: vars.syntax.function },
  '.cm-sdl-string': { color: vars.syntax.string },
  '.cm-sdl-number': { color: vars.syntax.number },
  '.cm-sdl-comment': { color: vars.syntax.comment },
});

/** Message rows, tinted through the gutters. */
const messages = EditorView.theme({
  '.cm-sdl-message-warning': {
    backgroundColor: vars.status.warningBg,
  },
  '.cm-sdl-message-danger': { backgroundColor: vars.status.dangerBg },
  '.cm-sdl-message': {
    display: 'flex',
    alignItems: 'baseline',
    gap: vars.space[2],
    minHeight: `${MESSAGE_ROW_HEIGHT}px`,
    boxSizing: 'border-box',
    paddingBlock: vars.space[1.5],
    // Lines up with the code.
    paddingInlineStart: vars.space[1.5],
    // Wraps in view, rather than at the end of the longest line.
    paddingInlineEnd: `calc(${vars.space[4]} + max(0px, 100% - var(${MESSAGE_WIDTH_VAR}, 100%)))`,
    // Long text must not widen the code.
    contain: 'inline-size',
    whiteSpace: 'normal',
    ...typography.bodyDense,
    color: vars.text.primary,
  },
  '.cm-sdl-message-dot': {
    flexShrink: 0,
    width: '0.4375rem',
    height: '0.4375rem',
    borderRadius: '50%',
    // An empty box's baseline is its bottom edge.
    transform: 'translateY(-1px)',
  },
  '.cm-sdl-message-warning .cm-sdl-message-dot': {
    backgroundColor: vars.status.warning,
  },
  '.cm-sdl-message-danger .cm-sdl-message-dot': {
    backgroundColor: vars.status.danger,
  },
  '.cm-sdl-message-code': {
    // A name that does not fit moves to the next line whole.
    display: 'inline-block',
    marginInlineStart: vars.space[2.5],
    ...typography.codeSmall,
    color: vars.text.secondary,
  },
});

/** Rows, the find panel and the annotation column, for read-only views. */
const viewer = EditorView.theme({
  // Read-only: text can be selected and copied, but there is no caret.
  '.cm-cursorLayer': { display: 'none' },

  // Rows. The selected row replaces CodeMirror's active line.
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent' },
  '.cm-sdl-hover': { backgroundColor: vars.bg.hover },
  '.cm-sdl-selected': { backgroundColor: vars.bg.selected },
  '.cm-gutterElement.cm-sdl-selected': { color: vars.text.primary },
  '.cm-sdl-dimmed': { opacity: 0.35 },
  // The line the keys act on, shown while the keyboard has focus on the text.
  '&:has(.cm-content:focus-visible) .cm-sdl-active:not(.cm-sdl-selected)': {
    backgroundColor: vars.bg.hover,
  },
  '&:has(.cm-content:focus-visible) .cm-line.cm-sdl-active': {
    boxShadow: `inset 2px 0 0 ${vars.focus.ring}`,
  },

  // Words for what a gutter shows, read with the line and not drawn.
  '.cm-line[data-sdl-note]::before, .cm-line[data-sdl-annotation]::after': {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
  '.cm-line[data-sdl-note]::before': { content: 'attr(data-sdl-note) ". "' },
  '.cm-line[data-sdl-annotation]::after': { content: '". " attr(data-sdl-annotation)' },
  // A click places a selection, which would outline brackets in a read-only view.
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { outline: 'none' },

  // Fold markers show on the hovered row, and always once folded.
  '.cm-foldGutter .cm-gutterElement:not(.cm-sdl-hover) span[title="Fold line"]': {
    visibility: 'hidden',
  },

  // Type links keep the type's color and underline on hover.
  '.cm-sdl-link': { color: 'inherit', textDecoration: 'none' },
  '.cm-sdl-link:hover': { textDecoration: 'underline' },

  // Hover card: CodeMirror's tooltip only places it. The surface is the primitives' panel, on the card.
  '.cm-tooltip.cm-tooltip-hover, .cm-tooltip.cm-sdl-card-host': {
    marginTop: vars.space[1],
    borderRadius: 0,
    backgroundColor: 'transparent',
    boxShadow: 'none',
  },
  '.cm-sdl-card': {
    width: '360px',
    maxWidth: 'calc(100vw - 32px)',
    boxSizing: 'border-box',
    ...typography.bodyDense,
  },
  '.cm-sdl-card a': {
    color: vars.text.link,
    textDecorationColor: vars.link.underline,
  },

  // Find bar panel and its matches.
  '.cm-panels': {
    color: vars.text.secondary,
    backgroundColor: vars.bg.surface,
  },
  '.cm-panels.cm-panels-top': {
    borderBottom: `1px solid ${vars.border.subtle}`,
  },
  '.cm-searchMatch': {
    backgroundColor: vars.fill.accentSoftHover,
    outline: 'none',
  },
  '.cm-searchMatch.cm-searchMatch-selected': {
    outline: `1px solid ${vars.accent.line}`,
  },

  // Annotation column. Long lines scroll under it, so it needs an edge.
  '.cm-gutters.cm-gutters-after': {
    borderInlineStart: `1px solid ${vars.border.subtle}`,
    // Clips the column while its width slides.
    overflow: 'hidden',
  },
  '.cm-sdl-annotations': { flexShrink: 0 },
  '.cm-sdl-annotations .cm-gutterElement': {
    paddingInlineStart: vars.space[2],
    paddingInlineEnd: vars.space[3.5],
  },
  '.cm-sdl-annotation': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: vars.space[3],
    height: row,
  },
  // Sized up front, as the icon renders just after the row is measured.
  '.cm-sdl-tag-icon': {
    flexShrink: 0,
    width: '0.75rem',
    height: '0.75rem',
  },
  '.cm-sdl-bar': {
    display: 'block',
    width: '90px',
    height: '0.25rem',
    borderRadius: vars.radius['2xs'],
    backgroundColor: vars.bg.track,
    overflow: 'hidden',
  },
  '.cm-sdl-bar > span': {
    display: 'block',
    height: '100%',
    borderRadius: vars.radius['2xs'],
    backgroundColor: vars.accent.line,
  },
  '.cm-sdl-error': {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    fontFamily: vars.font.sans,
    fontSize: vars.type.label.size,
    color: vars.text.secondary,
    whiteSpace: 'nowrap',
  },
  '.cm-sdl-error::before': {
    content: '""',
    width: '0.375rem',
    height: '0.375rem',
    borderRadius: '50%',
    backgroundColor: vars.status.danger,
  },
  '.cm-sdl-value': {
    minWidth: '56px',
    textAlign: 'end',
    ...typography.codeSmall,
    color: vars.text.primary,
  },
});

// The Editor's theme comes first, so without Prec.high it wins ties.

/** Line height and message rows, for any language. */
export const rowTheme: Extension = Prec.high([lines, messages]);

/** SDL's colors. */
export const sdlColors: Extension = Prec.high(colors);

/** Everything a read-only SDL view needs. */
export const sdlTheme: Extension = [rowTheme, sdlColors, Prec.high(viewer)];
