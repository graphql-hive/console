import { useEffect, useRef, useState, type ReactElement } from 'react';
import type {
  CoordinateOperation,
  CoordinateUsageProps,
} from '../../../components/blocks/schema/coordinate-usage';
import { RunSheet, type RunSheetProps } from '../../../components/patterns/run-sheet/run-sheet';
import { runSheetLabels } from '../../../fixtures/labels';
import { runResult, runSheets, type RunResult } from '../../../fixtures/run-sheet';

export const runSheetKinds = ['field', 'variables', 'mutation', 'subscription'] as const;

export type RunSheetKind = (typeof runSheetKinds)[number];

export type OpenSheet = { kind: RunSheetKind; title?: string };

// Stands in for the endpoint: long enough to see the running state.
const wait = 900;
const nothing = () => undefined;
// Lab has no page yet, so the link stays where it is.
const openInLab = {
  href: '#lab',
  onClick: (event: { preventDefault: () => void }) => event.preventDefault(),
};

type SheetProps = { sheet: OpenSheet; onClose: () => void };

/** The run sheet on fixtures: nothing is sent, and the drawn result shows after a moment. */
export function SchemaRunSheet({ sheet, onClose }: SheetProps): ReactElement {
  const drawn = runSheets[sheet.kind];
  const [operation, setOperation] = useState(drawn.operation);
  const [variables, setVariables] = useState(drawn.variables);
  const [state, setState] = useState<NonNullable<RunSheetProps['state']>>('ready');
  // Try a field and a subscription are drawn with a result. The others start empty.
  const [ran, setRan] = useState(sheet.kind === 'field');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const subscription = sheet.kind === 'subscription';
  const result = subscription
    ? state === 'listening'
      ? drawn.result
      : { label: 'Events' }
    : ran
      ? { ...runSheets.field.result, ...(state === 'running' ? { code: undefined } : {}) }
      : { label: runSheetLabels.response };

  return (
    <RunSheet
      open
      onOpenChange={open => (open ? undefined : onClose())}
      title={sheet.title ?? drawn.title}
      description={drawn.description}
      state={state}
      warning={'warning' in drawn ? drawn.warning : undefined}
      endpoint={subscription && state !== 'listening' ? runSheets.field.endpoint : drawn.endpoint}
      operation={{ label: drawn.operationLabel, code: operation, onCodeChange: setOperation }}
      variables={{ label: runSheetLabels.variables, code: variables, onCodeChange: setVariables }}
      result={result}
      onRun={() => {
        if (subscription) {
          setState('listening');
          return;
        }
        setRan(true);
        setState('running');
        timer.current = setTimeout(() => setState('ready'), wait);
      }}
      onStop={() => setState('ready')}
      openInLab={openInLab}
      labels={runSheetLabels}
    />
  );
}

type Ran = { hash: string; name: string; done: boolean };

export type SchemaRun = {
  /** For the operations table: Run on a row, and the popover under the one that ran. */
  operations: Pick<NonNullable<CoordinateUsageProps['operations']>, 'onRun' | 'result'>;
  /** Opens the sheet with a starter query for the coordinate. */
  tryField: (coordinate: string) => void;
  /** The open sheet, if any. Render it once. */
  sheet: ReactElement | null;
};

/**
 * Running an operation on fixtures: nothing is sent. A query with no variables shows its result
 * under Run after a moment; anything else opens the sheet first. `outcome` is what comes back.
 */
export function useSchemaRun(outcome: RunResult, startSheet?: RunSheetKind): SchemaRun {
  const [ran, setRan] = useState<Ran>();
  const [sheet, setSheet] = useState<OpenSheet | undefined>(
    startSheet ? { kind: startSheet } : undefined,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onRun = (operation: CoordinateOperation) => {
    if (operation.needsVariables) {
      setSheet({ kind: 'variables', title: `Run ${operation.name}` });
      return;
    }
    clearTimeout(timer.current);
    setRan({ hash: operation.hash, name: operation.name, done: false });
    timer.current = setTimeout(
      () => setRan(current => (current ? { ...current, done: true } : current)),
      wait,
    );
  };

  return {
    operations: {
      onRun,
      result: ran
        ? {
            hash: ran.hash,
            open: true,
            onOpenChange: open => (open ? nothing() : setRan(undefined)),
            ...runResult(ran.name, ran.done ? outcome : 'running'),
            openInLab: { ...openInLab, children: runSheetLabels.openInLab },
          }
        : undefined,
    },
    tryField: coordinate => setSheet({ kind: 'field', title: `Try ${coordinate}` }),
    sheet: sheet ? (
      <SchemaRunSheet
        key={`${sheet.kind} ${sheet.title}`}
        sheet={sheet}
        onClose={() => setSheet(undefined)}
      />
    ) : null,
  };
}
