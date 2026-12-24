import { createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { RangeSetBuilder, type EditorState, type Extension } from '@codemirror/state';
import {
  Decoration,
  gutter,
  GutterMarker,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
} from '@codemirror/view';
import { Icon, type IconName } from '@graphql-hive/honeycomb-primitives';
import { tagStyles } from '@graphql-hive/honeycomb-primitives/components/primitives/tag/tag.css';
import {
  lineStateField,
  setLineData,
  type LineData,
  type SdlAnnotation,
  type SdlTag,
} from './line-state';
import { lineNote } from './line-words';
import { rowAtLine, sdlRows } from './sdl-rows';

const tagClass = tagStyles.tag({ tone: 'neutral', mono: false, removable: false });

// Icons are React components, so each icon in the column is a small root,
// unmounted with the marker that owns it.
const iconRoots = new WeakMap<Node, Root>();

const iconElement = (name: IconName, owner: Node) => {
  const host = document.createElement('span');
  host.className = 'cm-sdl-tag-icon';
  const root = createRoot(host);
  root.render(createElement(Icon, { name, size: 12 }));
  iconRoots.set(owner, root);
  return host;
};

class AnnotationMarker extends GutterMarker {
  readonly annotation: SdlAnnotation | undefined;
  readonly tag: SdlTag | undefined;

  constructor(annotation: SdlAnnotation | undefined, tag: SdlTag | undefined) {
    super();
    this.annotation = annotation;
    this.tag = tag;
  }

  override eq(other: AnnotationMarker) {
    return (
      other.tag?.label === this.tag?.label &&
      other.tag?.icon === this.tag?.icon &&
      other.annotation?.value === this.annotation?.value &&
      other.annotation?.ratio === this.annotation?.ratio &&
      other.annotation?.error === this.annotation?.error
    );
  }

  override toDOM() {
    const row = document.createElement('div');
    row.className = 'cm-sdl-annotation';
    if (this.tag) {
      const tag = row.appendChild(document.createElement('span'));
      tag.className = `${tagClass} cm-sdl-tag`;
      if (this.tag.icon) tag.append(iconElement(this.tag.icon, row));
      tag.append(this.tag.label);
    }
    if (this.annotation) {
      const { ratio, value, error } = this.annotation;
      if (error) {
        const mark = row.appendChild(document.createElement('span'));
        mark.className = 'cm-sdl-error';
        mark.textContent = error;
      }
      if (ratio !== undefined) {
        const bar = row.appendChild(document.createElement('span'));
        bar.className = 'cm-sdl-bar';
        const fill = bar.appendChild(document.createElement('span'));
        fill.style.width = `${Math.round(Math.min(Math.max(ratio, 0), 1) * 100)}%`;
      }
      const text = row.appendChild(document.createElement('span'));
      text.className = 'cm-sdl-value';
      text.textContent = value;
    }
    return row;
  }

  override destroy(dom: Node) {
    const root = iconRoots.get(dom);
    if (!root) return;
    iconRoots.delete(dom);
    // React may be mid-render when the view goes away.
    queueMicrotask(() => root.unmount());
  }
}

// An icon takes about two characters of a tag's width.
const tagLength = (tag: SdlTag) => tag.label.length + (tag.icon ? 2 : 0);

// Sized for the widest row, so the column keeps its width while scrolling.
const spacerFor = ({ annotations, tags }: LineData) => {
  let longest: SdlTag | undefined;
  for (const tag of tags?.values() ?? []) {
    if (!longest || tagLength(tag) > tagLength(longest)) longest = tag;
  }
  let error: string | undefined;
  for (const { error: next } of annotations?.values() ?? []) {
    if (next && next.length > (error?.length ?? 0)) error = next;
  }
  const annotation = annotations?.size ? { value: '', ratio: 0, error } : undefined;
  return new AnnotationMarker(annotation, longest);
};

const dataChanged = (update: ViewUpdate) =>
  update.transactions.some(tr => tr.effects.some(e => e.is(setLineData)));

/** What the column shows on a line, as words. */
const annotationWords = (state: EditorState, line: number) => {
  const { coordinate } = rowAtLine(state, line);
  if (coordinate === undefined) return undefined;
  const { data } = state.field(lineStateField);
  const annotation = data.annotations?.get(coordinate);
  const words = [data.tags?.get(coordinate)?.label, annotation?.error, annotation?.value].filter(
    word => word !== undefined && word !== '',
  );
  return words.length > 0 ? words.join(', ') : undefined;
};

const buildWords = (view: EditorView): DecorationSet => {
  const builder = new RangeSetBuilder<Decoration>();
  for (const { from, to } of view.visibleRanges) {
    for (let offset = from; offset <= to; ) {
      const line = view.state.doc.lineAt(offset);
      const words = annotationWords(view.state, line.number);
      if (words !== undefined) {
        builder.add(
          line.from,
          line.from,
          Decoration.line({ attributes: { 'data-sdl-annotation': words } }),
        );
      }
      offset = line.to + 1;
    }
  }
  return builder.finish();
};

// The column is a gutter, which screen readers skip, so each visible line carries its words too.
const annotationNotes = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildWords(view);
    }

    update(update: ViewUpdate) {
      const rowsChanged = update.state.facet(sdlRows) !== update.startState.facet(sdlRows);
      if (update.viewportChanged || update.docChanged || rowsChanged || dataChanged(update)) {
        this.decorations = buildWords(update.view);
      }
    }
  },
  { decorations: plugin => plugin.decorations },
);

const column = gutter({
  class: 'cm-sdl-annotations',
  side: 'after',
  // Every row gets an element, so row tints run through the column.
  renderEmptyElements: true,
  lineMarker(view, line) {
    const number = view.state.doc.lineAt(line.from).number;
    const { coordinate } = rowAtLine(view.state, number);
    if (coordinate === undefined) return null;
    const { data } = view.state.field(lineStateField);
    const annotation = data.annotations?.get(coordinate);
    const tag = data.tags?.get(coordinate);
    return annotation || tag ? new AnnotationMarker(annotation, tag) : null;
  },
  lineMarkerChange: dataChanged,
  initialSpacer: view => spacerFor(view.state.field(lineStateField).data),
  updateSpacer: (spacer, update) =>
    dataChanged(update) ? spacerFor(update.state.field(lineStateField).data) : spacer,
});

/** The trailing column: an optional tag and error, then a bar and a value. */
export const annotationGutter: Extension = [column, annotationNotes, lineNote.of(annotationWords)];
