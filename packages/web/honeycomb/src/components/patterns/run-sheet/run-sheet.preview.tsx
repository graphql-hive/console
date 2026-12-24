import { useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { runSheetLabels } from '../../../fixtures/labels';
import { runApiary, runResults, runSheets, type RunResult } from '../../../fixtures/run-sheet';
import { RunSheet } from './run-sheet';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/RunSheet';

type StageProps = { kind: keyof typeof runSheets; result: RunResult };

// Nothing is sent: Run is answered with `result` after a moment.
function Stage({ kind, result }: StageProps): ReactElement {
  const sheet = runSheets[kind];
  const [open, setOpen] = useState(true);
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
        apiary={runApiary(sheet, result)}
        openInLab={{ onClick: () => {} }}
        labels={runSheetLabels}
      />
    </div>
  );
}

/**
 * Figma's RunSheet: Apiary's Runner in a Sheet. A mutation gets its warning and a subscription
 * listens until Stop, from the operation's own kind.
 */
export const Playground = createPreview({
  controls: defineControls({
    kind: {
      type: 'radio',
      options: ['field', 'variables', 'mutation', 'subscription'],
      default: 'field',
    },
    result: { type: 'radio', options: runResults, default: 'data' },
  }),
  render: values => (
    <Stage key={`${values.kind} ${values.result}`} kind={values.kind} result={values.result} />
  ),
});
