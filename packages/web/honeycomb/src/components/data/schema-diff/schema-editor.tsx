import type { ReactElement, ReactNode } from 'react';
import { SdlDiff, SdlEditor } from '@graphql-hive/apiary/components';
import { Button, type ButtonAction } from '@graphql-hive/honeycomb-primitives';
import { schemaDiffStyles as styles } from './schema-diff.css';

export type SchemaEditorView = 'edit' | 'changes';

export type SchemaEditorProps = {
  /** The schema the edits start from, as SDL text. Changes compares with it. */
  before: string;
  /** The schema being written. */
  value: string;
  onValueChange: (value: string) => void;
  /** The editor, or what it has changed so far. */
  view: SchemaEditorView;
  /** What is edited: "users@8b0f2a7". */
  title: ReactNode;
  /** The line beside the title: "4 added, 1 removed". The host counts it, so it shows in both views. */
  summary?: ReactNode;
  /** A quiet button at the end of the bar: Prettify. */
  action?: Pick<ButtonAction, 'label' | 'onClick' | 'disabled'>;
  /** Holds the text still, as while it is being saved. */
  readOnly?: boolean;
  /** Placeholder lines while the schema is on its way. */
  loading?: boolean;
  /** The height of the lines under the bar, in px or any CSS length. */
  height?: number | string;
  labels: {
    /** Names the editor for assistive technology. */
    editor: string;
    /** In place of the lines when the schemas are too large to compare. */
    tooLarge: string;
  };
};

/**
 * Figma's SchemaDiff as an editor, for writing a proposal: the same frame and bar, over Apiary's
 * `SdlEditor`, or over its `SdlDiff` of what the edits have changed so far.
 */
export function SchemaEditor({
  before,
  value,
  onValueChange,
  view,
  title,
  summary,
  action,
  readOnly = false,
  loading = false,
  height = 320,
  labels,
}: SchemaEditorProps): ReactElement {
  return (
    <div className={styles.root}>
      <div className={styles.bar}>
        <span className={styles.title}>{title}</span>
        <span className={styles.summary}>{loading ? null : summary}</span>
        {action ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={action.onClick}
            disabled={action.disabled || readOnly || loading}
          >
            {action.label}
          </Button>
        ) : null}
      </div>
      <div className={styles.body}>
        {view === 'changes' || loading ? (
          <SdlDiff
            before={before}
            after={value}
            loading={loading}
            height={height}
            tooLarge={labels.tooLarge}
          />
        ) : (
          <SdlEditor
            value={value}
            onChange={onValueChange}
            readOnly={readOnly}
            label={labels.editor}
            height={height}
          />
        )}
      </div>
    </div>
  );
}
