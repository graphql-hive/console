import { useRef, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { runSheetLabels } from '../../../fixtures/labels';
import { runApiary, runOperation, runResults, type RunResult } from '../../../fixtures/run-sheet';
import { RunResultPopover } from './run-result-popover';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/RunResultPopover';

type StageProps = { result: RunResult };

function Stage({ result }: StageProps): ReactElement {
  const anchor = useRef<HTMLSpanElement>(null);
  const [run, setRun] = useState(1);
  const [open, setOpen] = useState(true);
  return (
    <div className={foundationsStyles.page}>
      <span ref={anchor}>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setRun(n => n + 1);
            setOpen(true);
          }}
        >
          Run
        </Button>
      </span>
      {open ? (
        <RunResultPopover
          key={run}
          anchor={anchor}
          open
          onOpenChange={setOpen}
          label="Result of InviteDialog"
          apiary={runApiary({ query: runOperation('InviteDialog') }, result)}
          openInLab={{ href: '#lab', children: runSheetLabels.openInLab }}
        />
      ) : null}
    </div>
  );
}

/**
 * Figma's RunResultPopover: Apiary's RunResult under the Run button that opened it. It runs as it
 * opens; `slow` holds it on running. Operation opens to the document that ran.
 */
export const Playground = createPreview({
  controls: defineControls({
    result: { type: 'radio', options: runResults, default: 'data' },
  }),
  render: values => <Stage key={values.result} result={values.result} />,
});
