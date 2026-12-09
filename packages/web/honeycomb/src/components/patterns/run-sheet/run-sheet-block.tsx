import { useId, type ReactElement } from 'react';
import { Editor } from '@graphql-hive/apiary/components';
import { Icon } from '@graphql-hive/honeycomb-primitives';
import {
  CodeExcerpt,
  editorLanguage,
  type CodeExcerptProps,
} from '../../blocks/code-excerpt/code-excerpt';
import { codeExcerptStyles } from '../../blocks/code-excerpt/code-excerpt.css';
import { runSheetBlockStyles } from './run-sheet-block.css';

export type RunSheetBlockProps = Pick<CodeExcerptProps, 'code' | 'language'> & {
  /** What the code is: "Query", "Variables", "Response · 200 · 142 ms". */
  label: string;
  /**
   * `closed` and `open` put a caret before the label, for code people may want
   * but did not ask for. `none` always shows the code.
   */
  toggle?: 'none' | 'closed' | 'open';
  /** Called with the new state when the label is clicked. */
  onToggleChange?: (toggle: 'closed' | 'open') => void;
  /** Makes the code editable: called with the new text on every edit. */
  onCodeChange?: (code: string) => void;
};

/** Figma's RunSheetBlock: one labelled piece of code in RunSheet and RunResultPopover. */
export function RunSheetBlock({
  label,
  code,
  language = 'graphql',
  toggle = 'none',
  onToggleChange,
  onCodeChange,
}: RunSheetBlockProps): ReactElement {
  const codeId = useId();
  const shown = onCodeChange ? (
    <div className={`${codeExcerptStyles.root} ${runSheetBlockStyles.editable}`}>
      <Editor
        language={editorLanguage[language]}
        value={code}
        onChange={onCodeChange}
        label={label}
        plain
        height="auto"
      />
    </div>
  ) : (
    <CodeExcerpt code={code} language={language} />
  );

  if (toggle === 'none') {
    return (
      <div className={runSheetBlockStyles.root}>
        <span className={runSheetBlockStyles.label}>{label}</span>
        {shown}
      </div>
    );
  }

  const open = toggle === 'open';
  return (
    <div className={runSheetBlockStyles.root}>
      <button
        type="button"
        className={runSheetBlockStyles.head}
        aria-expanded={open}
        aria-controls={open ? codeId : undefined}
        onClick={() => onToggleChange?.(open ? 'closed' : 'open')}
      >
        <span className={runSheetBlockStyles.caret}>
          <Icon name={open ? 'caret-down' : 'caret-right'} size={12} />
        </span>
        <span className={runSheetBlockStyles.label}>{label}</span>
      </button>
      {open && (
        <div id={codeId} className={runSheetBlockStyles.scroll}>
          {shown}
        </div>
      )}
    </div>
  );
}
