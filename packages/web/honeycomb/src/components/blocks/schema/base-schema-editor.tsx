import type { ReactElement, ReactNode } from 'react';
import { SdlDiff, SdlEditor, type EditorDiagnostic } from '@graphql-hive/apiary/components';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { baseSchemaEditorStyles as styles } from './base-schema-editor.css';

export type BaseSchemaEditorProps = {
  /** The base schema as SDL text. */
  value: string;
  onValueChange: (value: string) => void;
  /**
   * Called after each check with the problems found and the text that was checked. Syntax errors
   * are errors; a type nothing defines is a warning.
   */
  onDiagnostics?: (diagnostics: readonly EditorDiagnostic[], text: string) => void;
  /** For someone who can read the base schema but not change it. */
  readOnly?: boolean;
  /** Placeholder lines while the schema is on its way. */
  loading?: boolean;
  /** Saves the text. It is the main button while it can be pressed. Leave it out with `readOnly`. */
  save?: { label: string; onClick: () => void; disabled?: boolean };
  /** Puts the saved text back. Leave it out while there is nothing to put back. */
  reset?: { label: string; onClick: () => void; disabled?: boolean };
  /** Where the text stands, beside the buttons: "Unsaved changes", "Fix 1 error to save". */
  status?: ReactNode;
  /** The height of the editor, in px or any CSS length. */
  height?: number | string;
  labels: {
    /** Names the editor for assistive technology. */
    editor: string;
  };
};

/**
 * Figma's Base schema editor: Apiary's `SdlEditor` in a frame, with its problems under their
 * lines, and Save, Reset and a line that says where the text stands under it.
 */
export function BaseSchemaEditor({
  value,
  onValueChange,
  onDiagnostics,
  readOnly = false,
  loading = false,
  save,
  reset,
  status,
  height = 320,
  labels,
}: BaseSchemaEditorProps): ReactElement {
  return (
    <div className={styles.root}>
      {loading ? (
        <SdlDiff before="" after="" loading frame="bordered" height={height} />
      ) : (
        <SdlEditor
          value={value}
          onChange={onValueChange}
          onDiagnostics={onDiagnostics}
          readOnly={readOnly}
          label={labels.editor}
          frame="bordered"
          height={height}
        />
      )}
      {save && !readOnly ? (
        <div className={styles.save}>
          <Button
            variant={save.disabled ? 'secondary' : 'primary'}
            size="sm"
            disabled={save.disabled || loading}
            onClick={save.onClick}
          >
            {save.label}
          </Button>
          {reset ? (
            <Button variant="secondary" size="sm" disabled={reset.disabled} onClick={reset.onClick}>
              {reset.label}
            </Button>
          ) : null}
          {status && !loading ? (
            <span className={styles.status} role="status">
              {status}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
