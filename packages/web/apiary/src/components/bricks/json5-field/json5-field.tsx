import { useId, type ReactNode } from 'react';
import { Editor, type EditorProps } from '../editor/editor';
import { json5FieldStyles as styles } from './json5-field.css';

/** A line under a field that says what is wrong with it, read out as it appears. */
export const FieldError = ({ id, children }: { id?: string; children: ReactNode }) => (
  <div id={id} className={styles.error} role="alert">
    {children}
  </div>
);

export type Json5FieldProps = Pick<EditorProps, 'frame' | 'height' | 'actions'> & {
  value: string;
  onChange: (value: string) => void;
  /** Names the editor for assistive technology. */
  label: string;
  /** What is wrong with the text, under the editor. */
  error?: ReactNode;
};

/** JSON5 typed by hand, such as variables or headers, with what is wrong with it underneath. */
export const Json5Field = ({
  value,
  onChange,
  label,
  frame = 'bordered',
  height = 160,
  actions,
  error,
}: Json5FieldProps) => {
  const errorId = useId();
  return (
    <>
      <Editor
        errorId={error ? errorId : undefined}
        language="json5"
        value={value}
        onChange={onChange}
        label={label}
        frame={frame}
        height={height}
        actions={actions}
      />
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </>
  );
};
