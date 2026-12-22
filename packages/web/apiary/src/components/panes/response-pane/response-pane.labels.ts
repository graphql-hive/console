import { duration, plural } from '../../../labels/format';

export type ResponsePaneLabels = {
  /** Names the pane for assistive technology. */
  region: string;
  viewsLabel: string;
  tabTable: string;
  tabJson: string;
  tabHeaders: string;
  tabEvents: string;
  tabPlan: string;
  tabPreflight: string;
  testing: string;
  testPassed: string;
  testFailed: string;
  stopped: string;
  listening: string;
  /** The Listening state with how long the subscription has been open, such as `1:05`. */
  listeningFor: (elapsed: string) => string;
  disconnected: string;
  running: string;
  notSent: string;
  noResponse: string;
  errors: (count: number) => string;
  /** The HTTP status with the error count beside it. */
  statusAndErrors: (status: number, errors: string) => string;
  eventCount: (count: number) => string;
  /** How long the run took, and how big the response is when that is known. */
  duration: (ms: number) => string;
  meta: (duration: string, size: string | undefined) => string;
  waiting: string;
  emptyTitle: string;
  emptyBody: string;
  /** With every document closed. */
  noDocumentBody: string;
  notSentTitle: string;
  preflightStoppedTitle: string;
  preflightStoppedBody: (operationName: string | undefined) => string;
  openPreflight: string;
  noAnswerTitle: string;
  noAnswerBody: string;
  /** The status of a run answered with made-up data, and the line under the head that says so. */
  mock: string;
  mockNote: string;
  closedTitle: string;
  closedBody: string;
  reconnect: string;
  waitingTitle: string;
  waitingBody: string;
  noPlanTitle: string;
  noPlanBody: string;
  eventsLabel: string;
  /** The events table's title when the events do not share one root field. */
  eventsTitle: string;
  eventsDetail: string;
  copyEvents: string;
  copiedEvents: string;
  clearEvents: string;
  receivedColumn: string;
  preflightTitle: string;
  preflightLog: string;
  preflightNotRun: string;
  preflightRunning: string;
  /** Each takes how long the run took, when that is known. */
  preflightRan: (took: string | undefined) => string;
  preflightTested: (took: string | undefined) => string;
  preflightFailed: (took: string | undefined) => string;
  preflightStopped: (took: string | undefined) => string;
  logLine: (message: string, line: number) => string;
  timeColumn: string;
  messageColumn: string;
  nameColumn: string;
  valueColumn: string;
  fieldColumn: string;
  pathColumn: string;
  codeColumn: string;
  responseHeaderCount: (count: number) => string;
  requestHeaderCount: (count: number) => string;
  responseHeaders: string;
  requestHeaders: string;
  copyAsJson: string;
  copiedHeaders: string;
  copiedResponse: string;
  copyFailed: string;
  items: (count: number) => string;
  oneObject: string;
  /** The detail of the `data` table when the response also has errors. */
  partialData: string;
  noMatchingRow: string;
  findLabel: string;
  findPlaceholder: string;
  findClear: string;
  findCount: (found: number, total: number) => string;
  /** Above the JSON: the length of its longest list, when it has one, and its size. */
  jsonSize: (items: number, size: string) => string;
  /** On a folded line in the JSON. */
  unfold: string;
  unfoldAll: string;
  foldLists: string;
  find: string;
  closeFind: string;
  downloadJson: string;
  findInResponse: string;
  /** Names the JSON view for assistive technology. */
  jsonLabel: string;
};

export const defaultResponsePaneLabels: ResponsePaneLabels = {
  region: 'Response',
  viewsLabel: 'Response views',
  tabTable: 'Table',
  tabJson: 'JSON',
  tabHeaders: 'Headers',
  tabEvents: 'Events',
  tabPlan: 'Query plan',
  tabPreflight: 'Preflight',
  testing: 'Testing',
  testPassed: 'Test passed',
  testFailed: 'Test failed',
  stopped: 'Stopped',
  listening: 'Listening',
  listeningFor: elapsed => `Listening, ${elapsed}`,
  disconnected: 'Disconnected',
  running: 'Running',
  notSent: 'Not sent',
  noResponse: 'No response',
  errors: count => plural(count, 'error'),
  statusAndErrors: (status, errors) => `${status}, ${errors}`,
  eventCount: count => plural(count, 'event'),
  duration,
  meta: (duration, size) => (size === undefined ? duration : `${duration} · ${size}`),
  waiting: 'Waiting for the response',
  emptyTitle: 'Nothing has run yet.',
  emptyBody: 'Run the operation to see its response here.',
  noDocumentBody: 'Open or start an operation, then run it.',
  notSentTitle: 'Not sent.',
  preflightStoppedTitle: 'The operation was not sent.',
  preflightStoppedBody: operationName =>
    `The preflight script stopped with an error, so Lab did not send ${operationName ?? 'the operation'}. Fix the script, or turn Preflight off to run without it.`,
  openPreflight: 'Open the preflight script',
  noAnswerTitle: 'The endpoint did not answer.',
  noAnswerBody:
    'It may be down, or it may not allow requests from this address (CORS). Your browser sends the request, so the endpoint has to allow it.',
  mock: 'Mock',
  mockNote: 'Made-up data built from the schema. Nothing was sent.',
  closedTitle: 'The connection closed.',
  closedBody: 'The events received so far are kept below.',
  reconnect: 'Reconnect',
  waitingTitle: 'Waiting for the first event.',
  waitingBody: 'The connection is open. Each event shows up here as a row when it arrives.',
  noPlanTitle: 'This response has no query plan.',
  noPlanBody:
    'A query plan shows how the gateway split the operation across subgraphs. Hive Gateway and Hive Router can send one with each response.',
  eventsLabel: 'Events',
  eventsTitle: 'Events',
  eventsDetail: 'one row per event, newest first',
  copyEvents: 'Copy events as JSON',
  copiedEvents: 'Copied the events as JSON',
  clearEvents: 'Clear',
  receivedColumn: 'Received',
  preflightTitle: 'Preflight',
  preflightLog: 'Preflight log',
  preflightNotRun: 'has not run yet',
  preflightRunning: 'running',
  preflightRan: took => `ran before this operation${took === undefined ? '' : `, ${took}`}`,
  preflightTested: took => `test run${took === undefined ? '' : `, ${took}`}`,
  preflightFailed: took => `failed after${took === undefined ? '' : ` ${took}`}`,
  preflightStopped: took => `stopped after${took === undefined ? '' : ` ${took}`}`,
  logLine: (message, line) => `${message} (line ${line})`,
  timeColumn: 'Time',
  messageColumn: 'Message',
  nameColumn: 'Name',
  valueColumn: 'Value',
  fieldColumn: 'Field',
  pathColumn: 'Path',
  codeColumn: 'Code',
  responseHeaderCount: count => `${count} from the endpoint`,
  requestHeaderCount: count => `${count} sent by Lab`,
  responseHeaders: 'Response headers',
  requestHeaders: 'Request headers',
  copyAsJson: 'Copy as JSON',
  copiedHeaders: 'Copied the headers as JSON',
  copiedResponse: 'Copied the response as JSON',
  copyFailed: 'Could not copy to the clipboard.',
  items: count => plural(count, 'item'),
  oneObject: '1 object',
  partialData: 'what did come back',
  noMatchingRow: 'No row has this text.',
  findLabel: 'Find in the table',
  findPlaceholder: 'Find in the table',
  findClear: 'Clear',
  findCount: (found, total) => `${found} of ${total}`,
  jsonSize: (items, size) =>
    `${items > 0 ? `${items.toLocaleString('en-US')} ${items === 1 ? 'item' : 'items'}, ` : ''}${size}`,
  unfold: 'Unfold',
  unfoldAll: 'Unfold all',
  foldLists: 'Fold lists',
  find: 'Find',
  closeFind: 'Close find',
  downloadJson: 'Download JSON',
  findInResponse: 'Find in the response',
  jsonLabel: 'Response as JSON',
};
