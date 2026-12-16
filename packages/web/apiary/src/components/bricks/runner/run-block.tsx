import { useId, type ReactElement } from 'react';
import type { GraphQLSchema } from 'graphql';
import { DisclosureCaret } from '@graphql-hive/honeycomb-primitives';
import { CodeView } from '../code-view/code-view';
import { runnerStyles as styles } from './runner.css';

export type RunBlockProps = {
  /** What the code is: "Query", "Variables", "Response · 200 · 142 ms". */
  label: string;
  code: string;
  /** `text` has no colors, for a message in place of a response. */
  language?: 'graphql' | 'json' | 'text';
  /** For completion and checks while a GraphQL block is edited. */
  schema?: GraphQLSchema | null;
  /**
   * `closed` and `open` put a caret before the label, for code people may want but did not ask
   * for. `none` always shows the code.
   */
  toggle?: 'none' | 'closed' | 'open';
  /** Called with the new state when the label is clicked. */
  onToggleChange?: (toggle: 'closed' | 'open') => void;
  /** Makes the code editable: called with the new text on every edit. */
  onCodeChange?: (code: string) => void;
  /** Reads the label out when it changes, for the block that says how a run ended. */
  announce?: boolean;
};

/** One labeled piece of code in a Runner or a RunResult. */
export const RunBlock = ({
  label,
  code,
  language = 'graphql',
  schema,
  toggle = 'none',
  onToggleChange,
  onCodeChange,
  announce = false,
}: RunBlockProps): ReactElement => {
  const codeId = useId();
  const shown = (
    <div className={onCodeChange ? `${styles.code} ${styles.editable}` : styles.code}>
      <CodeView
        code={code}
        language={language}
        onCodeChange={onCodeChange}
        schema={schema}
        label={label}
      />
    </div>
  );

  if (toggle === 'none') {
    return (
      <div className={styles.block}>
        <span className={styles.label} role={announce ? 'status' : undefined}>
          {label}
        </span>
        {shown}
      </div>
    );
  }

  const open = toggle === 'open';
  return (
    <div className={styles.block}>
      <button
        type="button"
        className={styles.head}
        aria-expanded={open}
        aria-controls={open ? codeId : undefined}
        onClick={() => onToggleChange?.(open ? 'closed' : 'open')}
      >
        <span className={styles.caret}>
          <DisclosureCaret open={open} size={12} />
        </span>
        <span className={styles.label}>{label}</span>
      </button>
      {open ? (
        <div id={codeId} className={styles.scroll}>
          {shown}
        </div>
      ) : null}
    </div>
  );
};
