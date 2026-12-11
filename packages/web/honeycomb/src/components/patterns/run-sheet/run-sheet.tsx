import type { ReactElement } from 'react';
import { Banner, Button, type ButtonProps } from '@graphql-hive/honeycomb-primitives';
import { Sheet, type SheetProps } from '../../floating/sheet/sheet';
import { RunSheetBlock, type RunSheetBlockProps } from './run-sheet-block';
import { runSheetStyles } from './run-sheet.css';

type EditableBlock = Required<Pick<RunSheetBlockProps, 'label' | 'code' | 'onCodeChange'>>;

export type RunSheetProps = Pick<SheetProps, 'open' | 'onOpenChange' | 'title' | 'description'> & {
  /**
   * `listening` is a subscription that has started: Run becomes Stop.
   * `running` waits for a response.
   */
  state?: 'ready' | 'running' | 'listening';
  /** Above the Run button, for an operation that changes data. */
  warning?: string;
  /** Where the operation is sent: "POST https://api.example.com/graphql". */
  endpoint: string;
  /** The operation's text, named by its kind: "Query". */
  operation: EditableBlock;
  variables: EditableBlock;
  /** The response or the events. Without `code`, the block says to run the operation, or that it is waiting. */
  result: { label: string; code?: string };
  onRun: () => void;
  onStop?: () => void;
  openInLab: Pick<ButtonProps, 'href' | 'render' | 'onClick'>;
  labels: SheetProps['labels'] & {
    run: string;
    stop: string;
    openInLab: string;
    /** In the result block before anything has run. */
    empty: string;
    /** In the result block while `running` has nothing to show yet. */
    waiting: string;
  };
};

/** Figma's RunSheet: runs an operation from a type page or an operation page, in a Sheet. */
export function RunSheet({
  open,
  onOpenChange,
  title,
  description,
  state = 'ready',
  warning,
  endpoint,
  operation,
  variables,
  result,
  onRun,
  onStop,
  openInLab,
  labels,
}: RunSheetProps): ReactElement {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      labels={labels}
    >
      <div className={runSheetStyles.root}>
        {warning ? <Banner tone="warning">{warning}</Banner> : null}
        <div className={runSheetStyles.bar}>
          {state === 'listening' ? (
            <Button variant="secondary" size="sm" icon="stop" onClick={onStop}>
              {labels.stop}
            </Button>
          ) : (
            // Figma draws no running Run button: disabled is a stand-in.
            <Button variant="primary" size="sm" disabled={state === 'running'} onClick={onRun}>
              {labels.run}
            </Button>
          )}
          <span className={runSheetStyles.endpoint}>{endpoint}</span>
          <Button variant="ghost" size="sm" {...openInLab}>
            {labels.openInLab}
          </Button>
        </div>
        <RunSheetBlock {...operation} />
        <RunSheetBlock {...variables} language="json" />
        <RunSheetBlock
          label={result.label}
          code={result.code ?? (state === 'running' ? labels.waiting : labels.empty)}
          language={result.code === undefined ? 'text' : 'json'}
        />
      </div>
    </Sheet>
  );
}
