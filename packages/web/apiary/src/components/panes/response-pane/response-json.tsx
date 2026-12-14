import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { codeFolding, foldEffect, unfoldAll } from '@codemirror/language';
import { closeSearchPanel, openSearchPanel } from '@codemirror/search';
import { EditorView, ViewPlugin } from '@codemirror/view';
import { ActionLink } from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { vars } from '../../../theme';
import { Editor } from '../../bricks/editor/editor';
import { PaneHead } from '../../bricks/pane/pane';
import { findExtensions, FindStore } from '../../bricks/sdl-shared/find';
import { FindBar } from '../../bricks/sdl-shared/find-bar';
import { byteSize, foldLine, listFolds, longestList } from './json-folds';
import type { ResponsePaneLabels } from './response-pane.labels';
import { responsePaneStyles as styles } from './response-pane.css';

type FindPanel = { view: EditorView; dom: HTMLElement };

const foldLists = (view: EditorView) => {
  const effects = listFolds(view.state.doc.toString()).map(range => foldEffect.of(range));
  if (effects.length > 0) view.dispatch({ effects });
  return effects.length;
};

// Read far enough for a first property with a long value, without copying a whole large object.
const FOLD_LINE_READS = 240;

const foldPlaceholder = (unfold: string) =>
  codeFolding({
    preparePlaceholder: (state, range) =>
      foldLine(state.doc.sliceString(range.from, Math.min(range.to, range.from + FOLD_LINE_READS))),
    placeholderDOM: (_view, onclick, prepared: string) => {
      const element = document.createElement('span');
      element.className = 'cm-foldPlaceholder';
      element.textContent = prepared;
      element.title = unfold;
      element.onclick = onclick;
      return element;
    },
  });

const findTheme = EditorView.theme({
  '.cm-foldPlaceholder': {
    margin: 0,
    padding: 0,
    border: 'none',
    backgroundColor: 'transparent',
    color: vars.text.primary,
    whiteSpace: 'pre',
    cursor: 'pointer',
  },
  '.cm-panels': { color: vars.text.secondary, backgroundColor: vars.bg.surface },
  '.cm-panels.cm-panels-top': { borderBottom: `1px solid ${vars.border.subtle}` },
  '.cm-searchMatch': { backgroundColor: vars.fill.accentSoftHover, outline: 'none' },
  '.cm-searchMatch.cm-searchMatch-selected': { outline: `1px solid ${vars.accent.line}` },
});

const download = (text: string, name: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

export type ResponseJsonProps = {
  response: string;
  /** The parsed response, to count from. */
  result: unknown;
  /** Names the downloaded file. */
  name?: string;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<ResponsePaneLabels>;
};

/**
 * The response as JSON under a row that says how big it is. A long list starts with each item
 * folded to a line, so the list can be read down before any item is opened; the row unfolds them
 * all, finds text, and downloads the response as a file.
 */
export const ResponseJson = ({ response, result, name, labels: own }: ResponseJsonProps) => {
  const labels = useLabels('responsePane', own);
  const [view, setView] = useState<EditorView | null>(null);
  const [panel, setPanel] = useState<FindPanel | null>(null);
  const [folded, setFolded] = useState(false);
  // eslint-disable-next-line react/hook-use-state
  const [store] = useState(() => new FindStore());

  const extensions = useMemo(
    () => [
      findTheme,
      foldPlaceholder(labels.unfold),
      findExtensions(store, setPanel, { startOpen: false }),
      ViewPlugin.define(created => {
        let live = true;
        // A view cannot dispatch while it is being built or updated.
        const fold = () =>
          queueMicrotask(() => {
            if (live) setFolded(foldLists(created) > 0);
          });
        queueMicrotask(() => {
          if (live) setView(created);
        });
        fold();
        return {
          update: update => {
            if (update.docChanged) fold();
          },
          destroy: () => {
            live = false;
            setView(null);
          },
        };
      }),
    ],
    [store, labels.unfold],
  );

  // The panel belongs to the view, so it goes when the view does.
  useEffect(() => {
    if (!view) setPanel(null);
  }, [view]);

  const items = useMemo(() => longestList(result), [result]);
  const size = useMemo(() => byteSize(new Blob([response]).size), [response]);
  const hasFolds = useMemo(() => listFolds(response).length > 0, [response]);

  return (
    <div className={styles.json}>
      <PaneHead className={styles.jsonHead}>
        <span className={styles.jsonSize}>{labels.jsonSize(items, size)}</span>
        <div className={styles.spacer} />
        {hasFolds && view ? (
          <ActionLink
            kind="inline"
            action={{
              label: folded ? labels.unfoldAll : labels.foldLists,
              onClick: () => {
                if (folded) {
                  unfoldAll(view);
                  setFolded(false);
                } else {
                  setFolded(foldLists(view) > 0);
                }
              },
            }}
          />
        ) : null}
        {view ? (
          <ActionLink
            kind="inline"
            action={{
              label: panel ? labels.closeFind : labels.find,
              onClick: () => {
                if (panel) closeSearchPanel(view);
                else openSearchPanel(view);
              },
            }}
          />
        ) : null}
        <ActionLink
          kind="inline"
          action={{
            label: labels.downloadJson,
            onClick: () => download(response, `${name ?? 'response'}.json`),
          }}
        />
      </PaneHead>
      <div className={styles.jsonEditor}>
        <Editor language="json5" value={response} readOnly extensions={extensions} />
      </div>
      {panel
        ? createPortal(
            <FindBar
              view={panel.view}
              store={store}
              placeholder={labels.findInResponse}
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              withColumn={false}
            />,
            panel.dom,
          )
        : null}
    </div>
  );
};
