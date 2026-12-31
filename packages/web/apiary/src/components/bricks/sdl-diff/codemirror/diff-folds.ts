import { Facet, RangeSetBuilder, StateEffect, StateField, type Extension } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  GutterMarker,
  WidgetType,
  type DecorationSet,
} from '@codemirror/view';
import { definitionLine } from '../../sdl-shared/go-to-definition';
import type { Folds } from '../compare/run-comparison';
import { defaultSdlDiffLabels, type SdlDiffLabels } from '../sdl-diff.labels';

/** Height of the row that stands for a folded run. */
export const FOLD_ROW_HEIGHT = 30;

export type FoldLabels = Pick<SdlDiffLabels, 'unchangedLines' | 'showLines'>;

/** What a folded run's row says. */
export const foldLabels = Facet.define<FoldLabels, FoldLabels>({
  combine: values => values[0] ?? defaultSdlDiffLabels,
});

/** Open the folded run at this offset. */
const openRun = StateEffect.define<number>();

class FoldedRun extends WidgetType {
  readonly lines: number;
  readonly labels: FoldLabels;

  constructor(lines: number, labels: FoldLabels) {
    super();
    this.lines = lines;
    this.labels = labels;
  }

  override eq(other: FoldedRun) {
    return other.lines === this.lines && other.labels === this.labels;
  }

  override get estimatedHeight() {
    return FOLD_ROW_HEIGHT;
  }

  override toDOM(view: EditorView) {
    const row = document.createElement('div');
    row.className = 'cm-sdl-folded';
    const button = row.appendChild(document.createElement('button'));
    button.type = 'button';
    button.textContent = this.labels.unchangedLines(this.lines);
    button.title = this.labels.showLines;
    button.onclick = () => {
      view.dispatch({ effects: openRun.of(view.posAtDOM(row)) });
    };
    return row;
  }
}

class FoldMarker extends GutterMarker {
  override readonly elementClass = 'cm-sdl-folded-gutter';
}

/** Carries a folded run's row across the gutter. */
export const foldMarker = new FoldMarker();

const buildFolds = ({ from, to, lines }: Folds, labels: FoldLabels) => {
  const builder = new RangeSetBuilder<Decoration>();
  for (const [i, start] of from.entries()) {
    const widget = new FoldedRun(lines[i] ?? 0, labels);
    builder.add(start, to[i] ?? start, Decoration.replace({ widget, block: true }));
  }
  return builder.finish();
};

const relabel = (folds: DecorationSet, labels: FoldLabels) => {
  const builder = new RangeSetBuilder<Decoration>();
  for (const cursor = folds.iter(); cursor.value; cursor.next()) {
    const run: unknown = cursor.value.spec.widget;
    const lines = run instanceof FoldedRun ? run.lines : 0;
    const widget = new FoldedRun(lines, labels);
    builder.add(cursor.from, cursor.to, Decoration.replace({ widget, block: true }));
  }
  return builder.finish();
};

const open = (folds: DecorationSet, from: number, to: number) =>
  folds.update({
    filterFrom: from,
    filterTo: to,
    filter: (start, end) => end < from || start > to,
  });

/** Folded runs of unchanged rows. A match or a definition in one opens it. */
export const diffFolds = (folds: Folds): Extension =>
  StateField.define<DecorationSet>({
    create: state => buildFolds(folds, state.facet(foldLabels)),
    update(value, tr) {
      const labels = tr.state.facet(foldLabels);
      if (labels !== tr.startState.facet(foldLabels)) value = relabel(value, labels);
      for (const effect of tr.effects) {
        if (effect.is(openRun)) {
          value = open(value, effect.value, effect.value);
        } else if (effect.is(definitionLine)) {
          const { from } = tr.state.doc.line(effect.value);
          value = open(value, from, from);
        }
      }
      if (tr.isUserEvent('select.search')) {
        const { from, to } = tr.state.selection.main;
        value = open(value, from, to);
      }
      return value;
    },
    provide: field => EditorView.decorations.from(field),
  });
