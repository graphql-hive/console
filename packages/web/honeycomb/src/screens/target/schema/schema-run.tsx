import { useState, type ReactElement } from 'react';
import type {
  CoordinateOperation,
  CoordinateUsageProps,
} from '../../../components/blocks/schema/coordinate-usage';
import { RunSheet } from '../../../components/patterns/run-sheet/run-sheet';
import { runSheetLabels } from '../../../fixtures/labels';
import { runApiary, runOperation, runSheets, type RunResult } from '../../../fixtures/run-sheet';

export const runSheetKinds = ['field', 'variables', 'mutation', 'subscription'] as const;

export type RunSheetKind = (typeof runSheetKinds)[number];

export type OpenSheet = { kind: RunSheetKind; title?: string };

// Lab has no page yet, so the link stays where it is.
const openInLab = {
  href: '#lab',
  onClick: (event: { preventDefault: () => void }) => event.preventDefault(),
};

type SheetProps = { sheet: OpenSheet; onClose: () => void; result?: RunResult };

/** The run sheet on fixtures: nothing is sent, and `result` comes back after a moment. */
export function SchemaRunSheet({ sheet, onClose, result = 'data' }: SheetProps): ReactElement {
  const drawn = runSheets[sheet.kind];
  return (
    <RunSheet
      open
      onOpenChange={open => (open ? undefined : onClose())}
      title={sheet.title ?? drawn.title}
      description={drawn.description}
      apiary={runApiary(drawn, result)}
      openInLab={openInLab}
      labels={runSheetLabels}
    />
  );
}

type Ran = { hash: string; name: string; run: number };

export type SchemaRun = {
  /** For the operations table: Run on a row, and the popover under the one that ran. */
  operations: Pick<NonNullable<CoordinateUsageProps['operations']>, 'onRun' | 'result'>;
  /** Opens the sheet with a starter query for the coordinate. */
  tryField: (coordinate: string) => void;
  /** The open sheet, if any. Render it once. */
  sheet: ReactElement | null;
};

/**
 * Running an operation on fixtures: nothing is sent. A query with no variables runs under its Run
 * button; anything else opens the sheet first. `outcome` is what comes back.
 */
export function useSchemaRun(outcome: RunResult, startSheet?: RunSheetKind): SchemaRun {
  const [ran, setRan] = useState<Ran>();
  const [sheet, setSheet] = useState<OpenSheet | undefined>(
    startSheet ? { kind: startSheet } : undefined,
  );

  const onRun = (operation: CoordinateOperation) => {
    if (operation.needsVariables) {
      setSheet({ kind: 'variables', title: `Run ${operation.name}` });
      return;
    }
    setRan(current => ({
      hash: operation.hash,
      name: operation.name,
      run: (current?.run ?? 0) + 1,
    }));
  };

  return {
    operations: {
      onRun,
      result: ran
        ? {
            hash: ran.hash,
            // A new store for each press, so each one runs again.
            key: `${ran.hash} ${ran.run} ${outcome}`,
            open: true,
            onOpenChange: open => (open ? undefined : setRan(undefined)),
            label: `Result of ${ran.name}`,
            apiary: runApiary({ query: runOperation(ran.name) }, outcome),
            openInLab: { ...openInLab, children: runSheetLabels.openInLab },
          }
        : undefined,
    },
    tryField: coordinate => setSheet({ kind: 'field', title: `Try ${coordinate}` }),
    sheet: sheet ? (
      <SchemaRunSheet
        key={`${sheet.kind} ${sheet.title} ${outcome}`}
        sheet={sheet}
        result={outcome}
        onClose={() => setSheet(undefined)}
      />
    ) : null,
  };
}
