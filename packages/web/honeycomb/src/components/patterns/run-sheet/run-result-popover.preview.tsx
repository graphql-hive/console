import { useRef, useState, type ReactElement } from 'react';
import { createPreview, defineControls, type NavPath } from 'react-foundry';
import { Button } from '@graphql-hive/honeycomb-primitives';
import { runSheetLabels } from '../../../fixtures/labels';
import { runResult, runResults, type RunResult } from '../../../fixtures/run-sheet';
import { RunResultPopover } from './run-result-popover';
import { foundationsStyles } from '../../../foundations/foundations.css';

export const nav: NavPath = 'Patterns/RunResultPopover';

type StageProps = { result: RunResult | 'running' };

function Stage({ result }: StageProps): ReactElement {
  const anchor = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(true);
  return (
    <div className={foundationsStyles.page}>
      <span ref={anchor}>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          Run
        </Button>
      </span>
      <RunResultPopover
        anchor={anchor}
        open={open}
        onOpenChange={setOpen}
        {...runResult('InviteDialog', result)}
        openInLab={{ href: '#lab', children: runSheetLabels.openInLab }}
      />
    </div>
  );
}

/**
 * Figma's RunResultPopover, under the Run button that opened it. Operation opens to the document
 * that ran and is closed to start with on every result.
 */
export const Playground = createPreview({
  controls: defineControls({
    result: { type: 'radio', options: ['running', ...runResults], default: 'data' },
  }),
  render: values => <Stage key={values.result} result={values.result} />,
});
