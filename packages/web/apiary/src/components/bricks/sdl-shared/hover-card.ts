import type { ReactNode } from 'react';
import {
  Facet,
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
} from '@codemirror/state';
import {
  hoverTooltip,
  showTooltip,
  type EditorView,
  type HoverTooltipSource,
  type Tooltip,
} from '@codemirror/view';
import { floatingStyles } from '@graphql-hive/honeycomb-primitives/components/floating/floating/floating.css';
import { lineStateField, type SdlLocation } from './line-state';
import type { Coordinate } from './sdl-index';
import { rowAtLine, type SdlSide } from './sdl-rows';

/** An open hover card, for the host's content to render into. `byKey` when the keyboard opened it. */
export type HoverCard = SdlLocation & { dom: HTMLElement; byKey: boolean };

export type RenderHover = (coordinate: Coordinate, side: SdlSide) => ReactNode;

const isBlank = (node: ReactNode) =>
  node === null || node === undefined || node === false || node === true || node === '';

type SetCard = (update: (card: HoverCard | null) => HoverCard | null) => void;

/** Open the card for this line from the keyboard. */
export const openKeyCard = StateEffect.define<number>();
/** Close the card the keyboard opened. */
export const closeKeyCard = StateEffect.define<null>();

/** The line whose card the keyboard opened, if any. It closes when the selection leaves the line. */
export const keyCardLine = StateField.define<number | null>({
  create: () => null,
  update(value, tr) {
    for (const effect of tr.effects) {
      if (effect.is(openKeyCard)) return effect.value;
      if (effect.is(closeKeyCard)) return null;
    }
    if (value === null) return value;
    if (tr.docChanged) return null;
    return tr.state.doc.lineAt(tr.state.selection.main.head).number === value ? value : null;
  },
});

/** Whether the host has a card for a line. Set by `hoverCard`. */
export const lineHasCard = Facet.define<
  (state: EditorState, line: number) => boolean,
  (state: EditorState, line: number) => boolean
>({
  combine: checks => (state, line) => checks.some(check => check(state, line)),
});

const closeFromCard = (view: EditorView, dom: HTMLElement) => {
  dom.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    view.dispatch({ effects: closeKeyCard.of(null) });
    view.focus();
  });
  dom.addEventListener('focusout', event => {
    const next = event.relatedTarget;
    if (next instanceof Node && (dom.contains(next) || next === view.contentDOM)) return;
    // Removing the card also takes the focus out of it, in the middle of the view's own update.
    queueMicrotask(() => {
      if (view.state.field(keyCardLine, false)) view.dispatch({ effects: closeKeyCard.of(null) });
    });
  });
};

const cardFor = (
  render: RenderHover,
  setCard: SetCard,
  state: EditorState,
  number: number,
  byKey: boolean,
): Tooltip | null => {
  const line = state.doc.line(number);
  const { side, coordinate } = rowAtLine(state, number);
  if (coordinate === undefined || isBlank(render(coordinate, side))) {
    return null;
  }
  const indent = /^\s*/.exec(line.text)?.[0].length ?? 0;
  return {
    pos: line.from + indent,
    end: line.to,
    above: false,
    create: view => {
      const dom = document.createElement('div');
      dom.className = `cm-sdl-card ${floatingStyles.floating({ kind: 'panel' })}`;
      // CodeMirror wraps a hover's card in a host of its own. A card it shows directly gets one here.
      let host = dom;
      if (byKey) {
        host = document.createElement('div');
        host.className = 'cm-sdl-card-host';
        host.append(dom);
        // Read when the host's content arrives, as focus may stay on the text.
        dom.setAttribute('aria-live', 'polite');
        closeFromCard(view, dom);
      }
      setCard(() => ({ dom, side, coordinate, byKey }));
      return {
        dom: host,
        destroy: () => setCard(card => (card?.dom === dom ? null : card)),
      };
    },
  };
};

/** The tooltip for the line at `pos`, if the host has content for it. */
export const hoverCardSource =
  (render: RenderHover, setCard: SetCard): HoverTooltipSource =>
  (view, pos) =>
    cardFor(render, setCard, view.state, view.state.doc.lineAt(pos).number, false);

/**
 * A card under a line's text after a short hover, or when the keyboard asks for it, for lines
 * with a coordinate the host has content for. It stays open while the pointer moves along the line
 * or into the card. The card is an empty element on the primitives' panel surface, which has no
 * padding; the host's content is portaled into it and brings its own.
 */
export const hoverCard = (render: RenderHover, setCard: SetCard): Extension => {
  const source = hoverCardSource(render, setCard);
  return [
    hoverTooltip(
      // CodeMirror reports a widget's line too, but only a row has a card.
      (view, pos, side) =>
        view.state.field(lineStateField).hover === null ? null : source(view, pos, side),
      { hideOnChange: true },
    ),
    keyCardLine,
    lineHasCard.of((state, line) => {
      const { side, coordinate } = rowAtLine(state, line);
      return coordinate !== undefined && !isBlank(render(coordinate, side));
    }),
    showTooltip.compute([keyCardLine], state => {
      const line = state.field(keyCardLine);
      return line === null ? null : cardFor(render, setCard, state, line, true);
    }),
  ];
};
