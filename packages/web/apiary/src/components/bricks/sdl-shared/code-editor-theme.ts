import { Prec, type Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { typography, vars } from '../../../theme';
import { rowTheme } from './sdl-theme';

const theme = EditorView.theme({
  '&': { minHeight: 'inherit' },
  '.cm-content': { paddingBlock: '0.75rem' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent' },

  // Completion, after the design's menu.
  '.cm-tooltip.cm-tooltip-autocomplete': {
    boxSizing: 'border-box',
    width: '296px',
    maxWidth: 'calc(100vw - 32px)',
    padding: vars.space[2],
    border: `1px solid ${vars.border.default}`,
    borderRadius: vars.radius.lg,
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': {
    display: 'grid',
    gap: vars.space[0.5],
    minWidth: 0,
    maxWidth: 'none',
    // Eight rows.
    maxHeight: '270px',
    borderRadius: 0,
    fontFamily: vars.font.sans,
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    boxSizing: 'border-box',
    height: '2rem',
    paddingBlock: vars.space[1.5],
    paddingInline: vars.space[2.5],
    borderRadius: vars.radius.md,
    ...typography.body,
    color: vars.text.primary,
  },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]': {
    color: vars.text.primary,
    backgroundColor: vars.bg.hover,
    boxShadow: 'none',
  },
  '.cm-completionLabel': {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  '.cm-completionMatchedText': { textDecoration: 'none', fontWeight: 500 },
  '.cm-completionDetail': {
    flexShrink: 0,
    marginInlineStart: 0,
    fontSize: vars.type.label.size,
    lineHeight: vars.type.label.lineHeight,
    fontStyle: 'normal',
    color: vars.text.tertiary,
  },
});

/** Line height, message rows and completion for an editor of any language. */
export const codeEditorTheme: Extension = [rowTheme, Prec.high(theme)];
