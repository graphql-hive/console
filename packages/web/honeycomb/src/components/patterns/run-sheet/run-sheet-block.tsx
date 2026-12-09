import { useId, type ReactElement } from 'react';
import { Icon } from '@graphql-hive/honeycomb-primitives';
import { CodeExcerpt, type CodeExcerptProps } from '../../blocks/code-excerpt/code-excerpt';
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
};

/** Figma's RunSheetBlock: one labelled piece of code in RunSheet and RunResultPopover. */
export function RunSheetBlock({
  label,
  code,
  language,
  toggle = 'none',
  onToggleChange,
}: RunSheetBlockProps): ReactElement {
  const codeId = useId();

  if (toggle === 'none') {
    return (
      <div className={runSheetBlockStyles.root}>
        <span className={runSheetBlockStyles.label}>{label}</span>
        <CodeExcerpt code={code} language={language} />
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
          <CodeExcerpt code={code} language={language} />
        </div>
      )}
    </div>
  );
}
