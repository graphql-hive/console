import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { runSheetLabels } from '../../../fixtures/labels';
import { runSheetFailed, runSheets } from '../../../fixtures/run-sheet';
import { RunSheet, type RunSheetProps } from './run-sheet';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/RunSheet';

type StageProps = {
  kind: keyof typeof runSheets;
  /** `running` and `failed` are not drawn in Figma. */
  run: 'as drawn' | 'running' | 'failed';
};

// Holds the sheet, the operation and its variables, as the app would.
function Stage({ kind, run }: StageProps): ReactElement {
  const sheet = runSheets[kind];
  const [open, setOpen] = useState(true);
  const [operation, setOperation] = useState(sheet.operation);
  const [variables, setVariables] = useState(sheet.variables);
  const state: RunSheetProps['state'] =
    run === 'running' ? 'running' : kind === 'subscription' ? 'listening' : 'ready';
  return (
    <div className={foundationsStyles.page}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open the sheet
      </Button>
      <RunSheet
        open={open}
        onOpenChange={setOpen}
        title={sheet.title}
        description={sheet.description}
        state={state}
        warning={'warning' in sheet ? sheet.warning : undefined}
        endpoint={sheet.endpoint}
        operation={{ label: sheet.operationLabel, code: operation, onCodeChange: setOperation }}
        variables={{ label: runSheetLabels.variables, code: variables, onCodeChange: setVariables }}
        result={run === 'failed' ? runSheetFailed : sheet.result}
        onRun={() => {}}
        onStop={() => {}}
        openInLab={{ onClick: () => {} }}
        labels={runSheetLabels}
      />
    </div>
  );
}

export const Playground = createPreview({
  controls: defineControls({
    kind: {
      type: 'radio',
      options: ['field', 'variables', 'mutation', 'subscription'],
      default: 'field',
    },
    run: { type: 'radio', options: ['as drawn', 'running', 'failed'], default: 'as drawn' },
  }),
  render: values => <Stage key={values.kind} kind={values.kind} run={values.run} />,
});
