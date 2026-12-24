import { Facet, Prec, RangeSet, type EditorState, type Extension } from '@codemirror/state';
import { Decoration, EditorView, gutterLineClass, GutterMarker, keymap } from '@codemirror/view';
import { definitionAt, goToDefinition } from './go-to-definition';
import { closeKeyCard, keyCardLine, lineHasCard, openKeyCard } from './hover-card';
import { lineStateField, selectLine } from './line-state';
import { describeLine } from './line-words';
import type { SdlToken } from './sdl-index';
import { sdlRows } from './sdl-rows';
import { defaultSdlLabels, type SdlLabels } from './sdl.labels';
import { typeHrefField } from './type-links';

export type LineKeyLabels = Pick<SdlLabels, 'selected' | 'hasDetails' | 'blankLine'>;

/** What the keyboard's moves are announced with. */
export const lineKeyLabels = Facet.define<LineKeyLabels, LineKeyLabels>({
  combine: values => values[0] ?? defaultSdlLabels,
});

const headLine = (state: EditorState) => state.doc.lineAt(state.selection.main.head);

const ACTIVE = 'cm-sdl-active';
const activeLine = Decoration.line({ class: ACTIVE });

class ActiveMarker extends GutterMarker {
  override readonly elementClass = ACTIVE;
}
const activeGutter = new ActiveMarker();

// A read-only view has no cursor, so the line its selection is on is the one the keys act on.
// The theme shows it only while the keyboard has focus on the text.
const activeRow: Extension = [
  EditorView.decorations.compute(['selection'], state =>
    Decoration.set(activeLine.range(headLine(state).from)),
  ),
  gutterLineClass.compute(['selection'], state =>
    RangeSet.of(activeGutter.range(headLine(state).from)),
  ),
];

const moveTo = (view: EditorView, line: number) => {
  view.dispatch({
    selection: { anchor: view.state.doc.line(line).from },
    scrollIntoView: true,
    userEvent: 'select',
  });
  return true;
};

/** The type and directive names on the selection's line that are defined somewhere else here. */
const namesOnLine = (view: EditorView): SdlToken[] => {
  const line = headLine(view.state);
  const names: SdlToken[] = [];
  for (const token of view.state.facet(sdlRows).tokens(line.from, line.to)) {
    if (token.kind !== 'type' && token.kind !== 'directive') continue;
    const target = definitionAt(view, token.from);
    if (target && target.from !== token.from) names.push(token);
  }
  return names;
};

/** The name the selection covers, if it covers exactly one. */
const selectedName = (view: EditorView) => {
  const { from, to } = view.state.selection.main;
  return from === to
    ? undefined
    : namesOnLine(view).find(name => name.from === from && name.to === to);
};

const stepName = (view: EditorView, step: 1 | -1) => {
  const names = namesOnLine(view);
  const { from, to } = view.state.selection.main;
  const at = names.findIndex(name => name.from === from && name.to === to);
  const next = at === -1 ? (step === 1 ? names[0] : undefined) : names[at + step];
  if (next) {
    view.dispatch({
      selection: { anchor: next.from, head: next.to },
      scrollIntoView: true,
      userEvent: 'select',
    });
  } else if (step === -1 && at === 0) {
    // Back off the first name, to the line itself.
    view.dispatch({ selection: { anchor: headLine(view.state).from }, userEvent: 'select' });
  }
  return true;
};

const enter = (view: EditorView) => {
  const name = selectedName(view);
  if (name) return goToDefinition(view, name.from);
  const labels = view.state.facet(lineKeyLabels);
  view.dispatch({
    effects: [selectLine.of(headLine(view.state).number), EditorView.announce.of(labels.selected)],
  });
  return true;
};

// The keyboard's match for Shift-Cmd/Ctrl-click on a type link.
const openLink = (view: EditorView) => {
  const name = selectedName(view);
  if (!name) return false;
  const href = view.state.field(typeHrefField)?.(view.state.sliceDoc(name.from, name.to));
  if (!href) return false;
  window.open(href, '_blank', 'noopener');
  return true;
};

const openCard = (view: EditorView) => {
  const { number } = headLine(view.state);
  if (view.state.facet(lineHasCard)(view.state, number)) {
    view.dispatch({ effects: openKeyCard.of(number) });
  }
  // Handled either way, so Space never scrolls the page under the view.
  return true;
};

const closeCard = (view: EditorView) => {
  if ((view.state.field(keyCardLine, false) ?? null) === null) return false;
  view.dispatch({ effects: closeKeyCard.of(null) });
  return true;
};

const keys = [
  Prec.highest(keymap.of([{ key: 'Escape', run: closeCard }])),
  Prec.high(
    keymap.of([
      { key: 'Home', run: view => moveTo(view, 1) },
      { key: 'End', run: view => moveTo(view, view.state.doc.lines) },
      { key: 'ArrowLeft', run: view => stepName(view, -1) },
      { key: 'ArrowRight', run: view => stepName(view, 1) },
      { key: 'Enter', run: enter },
      { key: 'Shift-Mod-Enter', run: openLink },
      { key: 'Space', run: openCard },
    ]),
  ),
];

const keyboardFocus = (view: EditorView) => {
  try {
    return view.contentDOM.matches(':focus-visible');
  } catch {
    return true;
  }
};

const isVisible = (view: EditorView, pos: number) =>
  view.visibleRanges.some(({ from, to }) => pos >= from && pos <= to);

// Tab lands on the selected row, or else on a line that is on screen.
const focus = EditorView.domEventHandlers({
  focus(_event, view) {
    if (!keyboardFocus(view)) return false;
    const head = headLine(view.state);
    const selected = view.state.field(lineStateField, false)?.selected ?? null;
    if (selected !== null && selected <= view.state.doc.lines) {
      if (selected !== head.number) moveTo(view, selected);
    } else if (!isVisible(view, head.from)) {
      const first = view.lineBlockAtHeight(view.scrollDOM.scrollTop);
      moveTo(view, view.state.doc.lineAt(first.from).number);
    }
    return false;
  },
  blur(event, view) {
    const next = event.relatedTarget;
    const intoCard = next instanceof Element && next.closest('.cm-sdl-card') !== null;
    if (!intoCard && (view.state.field(keyCardLine, false) ?? null) !== null) {
      view.dispatch({ effects: closeKeyCard.of(null) });
    }
    return false;
  },
});

// A screen reader is not told where an unseen selection went, so each move by key says the line.
const announce = EditorView.updateListener.of(update => {
  if (!update.selectionSet || !update.view.hasFocus) return;
  if (update.transactions.some(tr => tr.isUserEvent('select.pointer'))) return;
  const { state } = update;
  const line = headLine(state);
  const name = selectedName(update.view);
  const moved = line.number !== headLine(update.startState).number;
  if (!moved && !name) return;

  const labels = state.facet(lineKeyLabels);
  const words = name
    ? [state.sliceDoc(name.from, name.to)]
    : [
        line.text.trim() || labels.blankLine,
        ...describeLine(state, line.number),
        ...(state.facet(lineHasCard)(state, line.number) ? [labels.hasDetails] : []),
      ];
  update.view.dispatch({ effects: EditorView.announce.of(words.join('. ')) });
});

/**
 * A read-only SDL view by keyboard: arrows move a highlighted line, Enter selects it, Left and
 * Right step through the names on it and Enter on one goes to its definition, Space opens the
 * line's card.
 */
export const lineKeys: Extension = [activeRow, keys, focus, announce];
