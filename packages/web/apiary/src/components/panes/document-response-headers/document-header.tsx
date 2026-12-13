import { Button, Tooltip } from '@graphql-hive/honeycomb-primitives';
import type { ExecutionStatus } from '../../../store';
import { RunControl } from '../../primitives/run-control/run-control';
import { sharedStyles } from './shared.css';

export type DocumentHeaderProps = {
  operationName?: string;
  onExecute?: () => void;
  onCopy?: () => void;
  onPrettify?: () => void;
  status?: ExecutionStatus;
  onCancel?: () => void;
  error?: string;
};

export const DocumentHeader = ({
  operationName,
  onExecute,
  onCopy,
  onPrettify,
  status = 'idle',
  onCancel,
  error,
}: DocumentHeaderProps) => {
  return (
    <div className={sharedStyles.container}>
      <div className={sharedStyles.left}>
        <div className={sharedStyles.title}>Document</div>
      </div>
      <div className={sharedStyles.right}>
        <Tooltip content="Copy document" side="bottom">
          <Button
            iconOnly
            variant="ghost"
            size="xs"
            icon="copy"
            label="Copy document"
            onClick={onCopy}
          />
        </Tooltip>
        <Button variant="ghost" size="sm" aria-label="Prettify document" onClick={onPrettify}>
          Prettify
        </Button>
        <RunControl
          status={status}
          onRun={() => onExecute?.()}
          onCancel={onCancel}
          text={operationName ?? 'Run'}
          error={error}
        />
      </div>
    </div>
  );
};
