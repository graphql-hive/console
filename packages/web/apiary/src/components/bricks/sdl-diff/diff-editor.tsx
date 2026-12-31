import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { type EditorView } from '@codemirror/view';
import { viewHandle } from '../editor/codemirror/view-handle';
import { Editor } from '../editor/editor';
import { FindBar } from '../sdl-shared/find-bar';
import { definitionClick } from '../sdl-shared/go-to-definition';
import type { RenderHover } from '../sdl-shared/hover-card';
import { lineKeyLabels } from '../sdl-shared/line-keys';
import type { SdlRow } from '../sdl-shared/sdl-rows';
import { sdlTheme } from '../sdl-shared/sdl-theme';
import type { SdlLabels } from '../sdl-shared/sdl.labels';
import type { TypeHref } from '../sdl-shared/type-links';
import { useSdlExtensions } from '../sdl-shared/use-sdl-extensions';
import { diffDetailsExtension, setDetails } from './codemirror/diff-details';
import { diffFolds, foldLabels } from './codemirror/diff-folds';
import { diffRows, rowLabels } from './codemirror/diff-rows';
import { diffTheme } from './codemirror/diff-theme';
import type { DiffDetails } from './compare/diff-details';
import type { DiffView } from './compare/run-comparison';
import type { SdlDiffLabels } from './sdl-diff.labels';

const createBase = ({ rows, folds, lines }: DiffView) => {
  const handle: { view: EditorView | null } = { view: null };
  const extensions = [
    diffRows(rows, lines),
    diffFolds(folds),
    diffDetailsExtension(rows),
    definitionClick,
    sdlTheme,
    diffTheme,
    viewHandle(handle),
  ];
  return { handle, extensions };
};

export type DiffEditorProps = {
  diff: DiffView;
  details?: DiffDetails;
  onSelect?: (row: SdlRow) => void;
  typeHref?: TypeHref;
  renderHover?: RenderHover;
  labels: SdlDiffLabels;
  sdlLabels: SdlLabels;
};

/** One diff in an editor. Mount another for the next diff. */
export const DiffEditor = ({
  diff,
  details,
  onSelect,
  typeHref,
  renderHover,
  labels,
  sdlLabels,
}: DiffEditorProps) => {
  // eslint-disable-next-line react/hook-use-state
  const [{ handle, extensions: base }] = useState(() => createBase(diff));

  // Runs after Editor's own effect, so the view exists.
  useEffect(() => {
    if (details) handle.view?.dispatch({ effects: setDetails.of(details) });
  }, [handle, details]);

  const { extensions, findPanel, card } = useSdlExtensions(base, {
    onSelect,
    typeHref,
    renderHover,
  });
  const { unchangedLines, showLines, added, removed } = labels;
  const { selected, hasDetails, blankLine } = sdlLabels;
  const editorExtensions = useMemo(
    () => [
      extensions,
      foldLabels.of({ unchangedLines, showLines }),
      rowLabels.of({ added, removed }),
      lineKeyLabels.of({ selected, hasDetails, blankLine }),
    ],
    [extensions, unchangedLines, showLines, added, removed, selected, hasDetails, blankLine],
  );

  return (
    <>
      <Editor
        value={diff.text}
        readOnly
        label={labels.diff}
        description={sdlLabels.keysHelp}
        extensions={editorExtensions}
      />
      {findPanel &&
        createPortal(
          <FindBar
            view={findPanel.view}
            store={findPanel.store}
            withColumn={false}
            labels={sdlLabels}
          />,
          findPanel.dom,
        )}
      {card &&
        renderHover &&
        createPortal(
          renderHover(card.coordinate, card.side),
          card.dom,
          `${card.side} ${card.coordinate}`,
        )}
    </>
  );
};
