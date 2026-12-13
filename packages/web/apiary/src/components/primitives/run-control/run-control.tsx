import { forwardRef } from 'react';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { scope } from '../../../theme/scope';
import { runControlStyles } from './run-control.css';

/**
 * Mirrors the store's ExecutionStatus without importing it, so primitives stay
 * store-free. Callers pass the store's value, so a drift fails there.
 */
export type RunStatus = 'idle' | 'fetching' | 'streaming' | 'error';

export type RunControlProps = React.HTMLAttributes<HTMLDivElement> & {
  status: RunStatus;
  onRun: () => void;
  onCancel?: () => void;
  /** Button text when idle. */
  text?: string;
  error?: string;
};

/**
 * Run and stop for one operation, driven entirely by props so the same control
 * serves the document pane and a standalone run button. The
 * ref goes to the container so an overlay can anchor to this control.
 */
export const RunControl = forwardRef<HTMLDivElement, RunControlProps>(function RunControl(
  { status, onRun, onCancel, text = 'Run', error, ...props },
  ref,
) {
  const running = status === 'fetching' || status === 'streaming';

  return (
    <div {...scope} {...props} ref={ref} className={runControlStyles.container}>
      {/* In the DOM rather than only in a tooltip, so the message is reachable
          without hovering. */}
      {status === 'error' && error && (
        <span className={runControlStyles.error} role="alert" title={error}>
          {error}
        </span>
      )}

      {running ? (
        <Button size="sm" icon="stop" aria-label="Stop operation" onClick={onCancel}>
          Stop
        </Button>
      ) : (
        <Button variant="primary" size="sm" aria-label="Execute operation" onClick={onRun}>
          {text}
        </Button>
      )}
    </div>
  );
});
