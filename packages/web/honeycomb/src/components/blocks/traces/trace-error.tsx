import type { ReactElement, ReactNode } from 'react';
import { CodeLabel } from '@graphql-hive/honeycomb-primitives';
import { tracesStyles as styles } from './traces.css';

export type TraceErrorProps = {
  /** The error's type: "AbortError". */
  type: string;
  /** The subgraph it came from. */
  subgraph?: string;
  /** When in the trace it happened: "at 1.82s". */
  at: ReactNode;
  /** What went wrong, in a sentence. */
  message: ReactNode;
  /** The stack trace, one entry a line. */
  stack?: readonly string[];
};

/** Figma's TraceError: one error in a trace, with where and when it happened and its stack trace. */
export function TraceError({ type, subgraph, at, message, stack }: TraceErrorProps): ReactElement {
  return (
    <div className={styles.error}>
      <div className={styles.errorTop}>
        <span className={styles.errorType}>{type}</span>
        {subgraph ? <CodeLabel icon="package">{subgraph}</CodeLabel> : null}
        <span className={styles.errorWhen}>{at}</span>
      </div>
      <p className={styles.errorMessage}>{message}</p>
      {stack && stack.length > 0 ? <pre className={styles.stack}>{stack.join('\n')}</pre> : null}
    </div>
  );
}
