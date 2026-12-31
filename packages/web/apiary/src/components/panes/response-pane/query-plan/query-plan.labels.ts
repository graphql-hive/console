import { plural } from '../../../../labels/format';

export type QueryPlanLabels = {
  viewLabel: string;
  diagram: string;
  json: string;
  findLabel: string;
  findPlaceholder: string;
  findClear: string;
  /** Which match is current, of how many. Position is 0 when nothing matches. */
  findCount: (position: number, total: number) => string;
  fetchCount: (count: number) => string;
  zoomOut: string;
  zoomIn: string;
  zoom: (percent: number) => string;
  fit: string;
  fullScreen: string;
  leaveFullScreen: string;
  /** On a card for a fetch with no path, at the root of the operation. */
  root: string;
  parallel: string;
  condition: string;
  ifBranch: string;
  elseBranch: string;
  subscription: string;
  defer: string;
  primary: string;
  deferred: string;
  /** The subgraph of a fetch that does not name one. */
  unknownSubgraph: string;
  fetchRegion: (service: string) => string;
  fetchKind: string;
  batchFetchKind: string;
  close: string;
  landsAt: string;
  requires: string;
  variables: string;
  sends: string;
  copyOperation: string;
  copiedOperation: string;
  /** Names the JSON view for assistive technology. */
  jsonLabel: string;
  /** Names a fetch's operation for assistive technology. */
  operationLabel: string;
};

export const defaultQueryPlanLabels: QueryPlanLabels = {
  viewLabel: 'Query plan view',
  diagram: 'Diagram',
  json: 'JSON',
  findLabel: 'Find a fetch',
  findPlaceholder: 'Find a subgraph, type or path',
  findClear: 'Clear',
  findCount: (position, total) => (total === 0 ? '0' : `${position} of ${total}`),
  fetchCount: count => plural(count, 'fetch', 'fetches'),
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  zoom: percent => `${percent}%`,
  fit: 'Fit to the pane',
  fullScreen: 'Full screen',
  leaveFullScreen: 'Leave full screen',
  root: 'root',
  parallel: 'Parallel',
  condition: 'Condition',
  ifBranch: 'If',
  elseBranch: 'Else',
  subscription: 'Subscription',
  defer: 'Defer',
  primary: 'Primary',
  deferred: 'Deferred',
  unknownSubgraph: 'unknown',
  fetchRegion: service => `${service} fetch`,
  fetchKind: 'Fetch',
  batchFetchKind: 'BatchFetch',
  close: 'Close',
  landsAt: 'Lands at',
  requires: 'Requires',
  variables: 'Variables',
  sends: 'Sends',
  copyOperation: 'Copy operation',
  copiedOperation: 'Copied the operation',
  jsonLabel: 'Query plan as JSON',
  operationLabel: 'Operation sent to the subgraph',
};
