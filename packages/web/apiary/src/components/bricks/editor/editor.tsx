import { useId, useMemo, useState, type ReactNode } from 'react';
import type { GraphQLSchema } from 'graphql';
import { Prec, type Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { Button, CopyButton, Tooltip } from '@graphql-hive/honeycomb-primitives';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import { formatToken, isApplePlatform, SHORTCUTS } from '../../../keyboard';
import { useLabels } from '../../../labels/use-labels';
import { scope } from '../../../theme/scope';
import { editorLabels } from './codemirror/labels';
import { plainNumbered, plain as plainSetup } from './codemirror/theme';
import type { EditorLanguage } from './codemirror/types';
import { viewHandle } from './codemirror/view-handle';
import type { EditorLabels } from './editor.labels';
import { formatterFor, type EditorAction, type EditorFormat } from './format';
import { useCodemirror } from './hooks/use-codemirror';
import { editorStyles } from './editor.css';

const prettifyCombo = SHORTCUTS['editor.prettify'].combo;
// CodeMirror names a letter key in lower case, its modifiers as written.
const prettifyKey = prettifyCombo
  .map(token => (token.length === 1 ? token.toLowerCase() : token))
  .join('-');

export type EditorProps = {
  /** Language to parse and highlight; omit for plain text. */
  language?: EditorLanguage;
  /** Controlled document value. Provide together with `onChange`. */
  value?: string;
  /** Initial document value for uncontrolled usage. */
  defaultValue?: string;
  /** Called with the new document text on every edit. */
  onChange?: (value: string) => void;
  /**
   * GraphQL schema powering schema-aware completion, linting, and hover.
   * Only used when `language` is `graphql`.
   */
  schema?: GraphQLSchema;
  /** Render the document read-only. */
  readOnly?: boolean;
  /**
   * Extra CodeMirror extensions, e.g. from useOperationExtensions. Keep the
   * value stable: a new one reconfigures the editor.
   */
  extensions?: Extension;
  /** Optional visual frame around the editor. */
  frame?: 'none' | 'bordered';
  /** Explicit height; defaults to filling the parent. */
  height?: number | string;
  /**
   * Just the text: no line numbers, fold markers, active line or padding, and
   * long lines wrap. For a few lines to read inside a host's own frame.
   */
  plain?: boolean;
  /** With `plain`, keeps the line numbers beside the text. */
  lineNumbers?: boolean;
  /** Names the editor for assistive technology. */
  label?: string;
  /** Read after the name: how to use the editor by keyboard, such as how to leave it. */
  description?: string;
  /** The id of the element that says what is wrong with the text. Marks the editor invalid. */
  errorId?: string;
  /**
   * Buttons in the editor's bottom right corner, always shown. Prettify (also on its shortcut)
   * needs a formatter and an editable text; Copy all copies the whole text.
   */
  actions?: readonly EditorAction[];
  /** More buttons in that corner, after the editor's own, such as Save for a document. */
  extraActions?: ReactNode;
  /** Controls in the editor's bottom left corner, in a box like the one for the actions. */
  startActions?: ReactNode;
  /**
   * How Prettify rewrites the text, rejecting when it does not parse. Defaults to Prettier for
   * `language`: GraphQL, JSON5, JavaScript or TypeScript.
   */
  format?: EditorFormat;
  /** Strings for this placement, over the provider's. */
  labels?: Partial<EditorLabels>;
};

/**
 * A basic editor: text, language and read-only. Anything more arrives as
 * extensions. Works with or without ApiaryProvider.
 */
export const Editor = ({
  language,
  value,
  defaultValue,
  onChange,
  schema,
  readOnly,
  extensions,
  frame,
  height,
  plain = false,
  lineNumbers = false,
  label,
  description,
  errorId,
  actions,
  extraActions,
  startActions,
  format,
  labels: own,
}: EditorProps) => {
  const labels = useLabels('editor', own);
  const keyLabels = useLabels('shortcuts');
  // eslint-disable-next-line react/hook-use-state
  const [mac] = useState(isApplePlatform);
  // eslint-disable-next-line react/hook-use-state
  const [handle] = useState<{ view: EditorView | null }>(() => ({ view: null }));
  // One instance for the editor's life: a new one would be torn down and set up on every reconfigure.
  // eslint-disable-next-line react/hook-use-state
  const [trackView] = useState(() => viewHandle(handle));
  const formatter = format ?? formatterFor(language);
  const canPrettify =
    actions?.includes('prettify') === true && formatter !== undefined && !readOnly;
  const canCopy = actions?.includes('copy') === true;

  const latestFormatter = useLatest(formatter);
  const prettify = useLatest(() => {
    const view = handle.view;
    const tidy = latestFormatter.current;
    if (!view || !tidy) return;
    const text = view.state.doc.toString();
    tidy(text).then(
      next => {
        // Typing while Prettier loads wins over the tidy copy of older text.
        if (handle.view !== view || next === text || view.state.doc.toString() !== text) return;
        // One change, so a single undo brings the text back.
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } });
      },
      // Text that does not parse stays as written.
      () => {},
    );
  });
  const prettifyKeys = useMemo(
    () =>
      Prec.high(
        keymap.of([
          {
            key: prettifyKey,
            run: () => {
              prettify.current();
              return true;
            },
          },
        ]),
      ),
    [prettify],
  );

  const descriptionId = useId();
  const described = description !== undefined;
  const describedBy = [described ? descriptionId : '', errorId ?? ''].filter(Boolean).join(' ');
  const allExtensions = useMemo(
    () => [
      editorLabels.of(labels),
      plain ? (lineNumbers ? plainNumbered : plainSetup) : [],
      label === undefined ? [] : EditorView.contentAttributes.of({ 'aria-label': label }),
      describedBy ? EditorView.contentAttributes.of({ 'aria-describedby': describedBy }) : [],
      errorId ? EditorView.contentAttributes.of({ 'aria-invalid': 'true' }) : [],
      trackView,
      canPrettify ? prettifyKeys : [],
      extensions ?? [],
    ],
    [
      labels,
      plain,
      lineNumbers,
      label,
      describedBy,
      errorId,
      trackView,
      canPrettify,
      prettifyKeys,
      extensions,
    ],
  );
  const containerRef = useCodemirror({
    value,
    defaultValue,
    language,
    schema,
    readOnly,
    extensions: allExtensions,
    onChange,
  });

  const describedSpan = described ? (
    <span id={descriptionId} hidden>
      {description}
    </span>
  ) : null;
  const sized = height !== undefined ? { height } : undefined;

  if (!canPrettify && !canCopy && !extraActions && !startActions) {
    return (
      <>
        <div
          {...scope}
          ref={containerRef}
          className={editorStyles.container({ frame })}
          style={sized}
        />
        {describedSpan}
      </>
    );
  }

  return (
    <>
      <div {...scope} className={editorStyles.withActions} style={sized}>
        <div ref={containerRef} className={editorStyles.container({ frame })} />
        {startActions ? <div className={editorStyles.startActions}>{startActions}</div> : null}
        {canPrettify || canCopy || extraActions ? (
          <div className={editorStyles.actions}>
            {canPrettify ? (
              <Tooltip
                content={labels.prettify}
                keys={prettifyCombo.map(token => formatToken(token, mac, keyLabels))}
              >
                <Button
                  tooltip={false}
                  iconOnly
                  variant="ghost"
                  size="sm"
                  icon="magic-wand"
                  label={labels.prettify}
                  onClick={() => prettify.current()}
                />
              </Tooltip>
            ) : null}
            {canCopy ? (
              <CopyButton
                iconOnly
                size="sm"
                label={labels.copyAll}
                copiedLabel={labels.copied}
                onCopy={() => {
                  const { clipboard } = navigator as { clipboard?: Clipboard };
                  if (!clipboard) return Promise.reject(new Error('No clipboard'));
                  return clipboard.writeText(handle.view?.state.doc.toString() ?? '');
                }}
              />
            ) : null}
            {extraActions}
          </div>
        ) : null}
      </div>
      {describedSpan}
    </>
  );
};
