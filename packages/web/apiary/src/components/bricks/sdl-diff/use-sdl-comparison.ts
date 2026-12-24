import { useEffect, useState } from 'react';
import { useLatest } from '@graphql-hive/honeycomb-primitives/hooks/use-latest';
import type { DiffDetails } from './compare/diff-details';
import type { ComparisonRequest, ComparisonResult } from './compare/run-comparison';
import { startComparison } from './compare/start-comparison';

type State = {
  /** Counts comparisons, to tell one result from the next. */
  id: number;
  request?: ComparisonRequest;
  result?: ComparisonResult;
  details?: DiffDetails;
};

/** The diff of two documents, and then its colors and coordinates. Nothing while it runs. */
export const useSdlComparison = (
  { before, after, context }: ComparisonRequest,
  enabled: boolean,
  /** Called with each result as it arrives. */
  onResult?: (result: ComparisonResult) => void,
) => {
  const [state, setState] = useState<State>({ id: 0 });
  const report = useLatest(onResult);

  useEffect(() => {
    if (!enabled) return;
    const request = { before, after, context };
    return startComparison(request, {
      onResult: result => {
        setState(({ id }) => ({ id: id + 1, request, result }));
        report.current?.(result);
      },
      onDetails: details => setState(last => ({ ...last, details })),
    });
  }, [before, after, context, enabled, report]);

  const { id, request, result, details } = state;
  const current =
    enabled && request?.before === before && request.after === after && request.context === context;
  return current ? { id, result, details } : { id, result: undefined };
};
