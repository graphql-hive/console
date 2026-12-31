import type { ReactNode } from 'react';
import { Button } from '@graphql-hive/honeycomb-primitives';

export type RunButtonProps = {
  /** While a run, a test or a subscription is going: the button stops it. */
  running: boolean;
  onRun: () => void;
  onStop: () => void;
  /** "Run", "Run GetUser" or "Test". */
  label: ReactNode;
  stopLabel: string;
  /** For assistive technology, where `label` is shortened. */
  'aria-label'?: string;
  /** `secondary` where running is not the pane's main action, such as testing a script. */
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  shortcut?: readonly string[];
};

/** Runs something, and stops it while it runs. */
export const RunButton = ({
  running,
  onRun,
  onStop,
  label,
  stopLabel,
  'aria-label': ariaLabel,
  variant = 'primary',
  disabled,
  shortcut,
}: RunButtonProps) =>
  running ? (
    <Button variant="secondary" size="sm" icon="stop" onClick={onStop}>
      {stopLabel}
    </Button>
  ) : (
    <Button
      variant={variant}
      size="sm"
      disabled={disabled}
      shortcut={shortcut}
      aria-label={ariaLabel}
      onClick={onRun}
    >
      {label}
    </Button>
  );
