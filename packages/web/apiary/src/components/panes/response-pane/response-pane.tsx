import { useEffect, useMemo, useState } from 'react';
import {
  ActionLink,
  ScrollArea,
  SearchField,
  Status,
  Tabs,
  type DenseTableColumn,
  type DenseTableRow,
  type StatusProps,
  type TabEntry,
} from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppPick, useAppValue } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type {
  HttpExchange,
  PreflightLog,
  PreflightRun,
  ResponseView,
  SubscriptionEvent,
} from '../../../store';
import { errorCount, parseResponse } from '../../../store/execution/error-count';
import { Pane, PaneHead, PaneMessage, PaneNote } from '../../bricks/pane/pane';
import { SkeletonBars, type SkeletonBar } from '../../bricks/skeleton-bars/skeleton-bars';
import { useCopy } from '../copy-text';
import { byteSize } from './json-folds';
import { planOf } from './query-plan/plan';
import { QueryPlan } from './query-plan/query-plan';
import { ResponseJson } from './response-json';
import type { ResponsePaneLabels } from './response-pane.labels';
import { eventsTable, findRows, responseSections, type ResponseSection } from './response-sections';
import { LONG_TABLE, TableSection } from './table-section';
import { responsePaneStyles } from './response-pane.css';

type View = ResponseView;

const clock = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const time = (at: number) => clock.format(at);

// One event per row, newest first: when it arrived, then a column per field it carried.
const ResponseEvents = ({
  events,
  onClear,
  labels,
}: {
  events: readonly SubscriptionEvent[];
  onClear: () => void;
  labels: ResponsePaneLabels;
}) => {
  const copy = useCopy(labels.copyFailed);
  const { title, columns, rows } = useMemo(
    () => eventsTable(events, time, labels),
    [events, labels],
  );
  return (
    <TableSection
      title={title}
      detail={labels.eventsDetail}
      label={labels.eventsLabel}
      columns={columns}
      rows={rows}
    >
      <div className={responsePaneStyles.actions}>
        <ActionLink
          kind="inline"
          action={{
            label: labels.copyEvents,
            onClick: () =>
              copy(
                JSON.stringify(
                  events.map(event => ({
                    received: new Date(event.at).toISOString(),
                    result: JSON.parse(event.result) as unknown,
                  })),
                  null,
                  2,
                ),
                labels.copiedEvents,
              ),
          }}
        />
        <ActionLink kind="inline" action={{ label: labels.clearEvents, onClick: onClear }} />
      </div>
    </TableSection>
  );
};

const elapsed = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, '0');
  return minutes < 60
    ? `${minutes}:${rest}`
    : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${rest}`;
};

// How long a subscription has been open, so a quiet stream does not read as a broken one.
const ListeningStatus = ({
  since,
  labels,
}: {
  since: number | undefined;
  labels: ResponsePaneLabels;
}) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <Status tone="info">
      {since === undefined ? labels.listening : labels.listeningFor(elapsed(now - since))}
    </Status>
  );
};

const logColumns = (labels: ResponsePaneLabels): DenseTableColumn[] => [
  { key: 'time', header: labels.timeColumn, width: 86 },
  { key: 'message', header: labels.messageColumn },
];

const runDetail = (run: PreflightRun | undefined, labels: ResponsePaneLabels) => {
  if (!run) return labels.preflightNotRun;
  if (run.state === 'running') return labels.preflightRunning;
  const took = run.durationMs === undefined ? undefined : labels.duration(run.durationMs);
  if (run.state === 'passed')
    return run.test ? labels.preflightTested(took) : labels.preflightRan(took);
  return run.state === 'failed' ? labels.preflightFailed(took) : labels.preflightStopped(took);
};

// What the preflight script logged before this run, oldest first.
const ResponsePreflight = ({
  run,
  logs,
  labels,
}: {
  run: PreflightRun | undefined;
  logs: readonly PreflightLog[];
  labels: ResponsePaneLabels;
}) => (
  <TableSection
    title={labels.preflightTitle}
    detail={runDetail(run, labels)}
    label={labels.preflightLog}
    columns={logColumns(labels)}
    rows={logs.map((log, index) => {
      const message = log.line === undefined ? log.message : labels.logLine(log.message, log.line);
      return {
        key: String(index),
        cells: {
          time: time(log.at),
          message: log.level === 'error' ? { kind: 'error', value: message } : message,
        },
      };
    })}
  />
);

const headerColumns = (labels: ResponsePaneLabels): DenseTableColumn[] => [
  { key: 'name', header: labels.nameColumn, width: 140 },
  { key: 'value', header: labels.valueColumn },
];

const headerRows = (headers: Record<string, string>): DenseTableRow[] =>
  Object.entries(headers).map(([name, value]) => ({ key: name, cells: { name, value } }));

const SKELETON_BARS: readonly SkeletonBar[] = [
  { width: '10rem' },
  { width: '15.375rem' },
  { width: '20.75rem' },
  { width: '11.75rem' },
  { width: '17.125rem' },
  { width: '22.5rem' },
];

const NO_SECTIONS: ResponseSection[] = [];

const ResponseSectionItem = ({
  title,
  detail,
  columns,
  rows,
  found,
  labels,
}: ResponseSection & { found: ReturnType<typeof findRows>; labels: ResponsePaneLabels }) => {
  return (
    <TableSection
      title={title}
      detail={detail}
      label={title}
      columns={columns}
      rows={found}
      total={rows.length}
    >
      {rows.length > 0 && found.length === 0 ? (
        <div className={responsePaneStyles.sectionEmpty}>{labels.noMatchingRow}</div>
      ) : null}
    </TableSection>
  );
};

const HeadersSection = ({
  title,
  count,
  headers,
  labels,
}: {
  title: string;
  count: (count: number) => string;
  headers: Record<string, string>;
  labels: ResponsePaneLabels;
}) => {
  const rows = headerRows(headers);
  return (
    <TableSection
      title={title}
      detail={count(rows.length)}
      label={title}
      columns={headerColumns(labels)}
      rows={rows}
    />
  );
};

const ResponseHeaders = ({
  exchange,
  labels,
}: {
  exchange: HttpExchange;
  labels: ResponsePaneLabels;
}) => {
  const copy = useCopy(labels.copyFailed);
  return (
    <>
      <HeadersSection
        title={labels.responseHeaders}
        count={labels.responseHeaderCount}
        headers={exchange.responseHeaders}
        labels={labels}
      />
      <HeadersSection
        title={labels.requestHeaders}
        count={labels.requestHeaderCount}
        headers={exchange.requestHeaders}
        labels={labels}
      />
      <div className={responsePaneStyles.actions}>
        <ActionLink
          kind="inline"
          action={{
            label: labels.copyAsJson,
            onClick: () =>
              copy(
                JSON.stringify(
                  { response: exchange.responseHeaders, request: exchange.requestHeaders },
                  null,
                  2,
                ),
                labels.copiedHeaders,
              ),
          }}
        />
      </div>
    </>
  );
};

/** A view of the response a host can leave out. Query plan and Preflight follow the host's `data`. */
export type LabResponseTab = 'json' | 'table' | 'events' | 'headers';

export type ResponsePaneProps = {
  /** The views offered, all of them when left out. A view left out falls back to the first one offered. */
  tabs?: readonly LabResponseTab[];
  /** Strings for this placement, over the provider's. */
  labels?: Partial<ResponsePaneLabels>;
};

/**
 * The response to the last run. The head holds the views as icon tabs, then the state and timing
 * of the run; under it is the response as tables or as JSON, or a short message when there is none.
 * The Query plan tab is there when the host's `data.queryPlan` says the gateway can send one.
 */
export const ResponsePane = ({ tabs: offered, labels: own }: ResponsePaneProps = {}) => {
  const labels = useLabels('responsePane', own);
  const { queryPlan, cors } = useAppValue('data');
  const {
    response,
    status,
    error,
    errorKind,
    durationMs,
    exchange,
    subscription,
    events,
    eventsDropped,
    clearEvents,
    subscriptionStartedAt,
    responseView: chosenView,
    responseViewPicked: pickedWhileSubscribed,
    setResponseView,
    queryPlanFullScreen: planFullScreen,
    setQueryPlanFullScreen: setPlanFullScreen,
    execute,
    operationName,
    preflightEnabled,
    preflight,
    preflightLogs,
    setPreflightOpen,
    mocked,
    activeDocumentId,
  } = useAppPick(
    'response',
    'status',
    'error',
    'errorKind',
    'durationMs',
    'exchange',
    'subscription',
    'events',
    'eventsDropped',
    'clearEvents',
    'subscriptionStartedAt',
    'responseView',
    'responseViewPicked',
    'setResponseView',
    'queryPlanFullScreen',
    'setQueryPlanFullScreen',
    'execute',
    'operationName',
    'preflightEnabled',
    'preflight',
    'preflightLogs',
    'setPreflightOpen',
    'mocked',
    'activeDocumentId',
  );

  // A run with no HTTP exchange has no headers to show, so the tab goes and the view falls back.
  // A subscription shows its events first. Without one the Events tab goes, and the view falls back.
  // The Preflight tab is there while Preflight is on, and after a Test. The store brings it to the
  // front for a Test and for a failed script. A view the host leaves out shows the first one offered.
  const hasPreflight = preflightEnabled || preflight !== undefined;
  const preflightFailed = status === 'error' && preflight?.state === 'failed' && !preflight.test;
  const hasPlan = queryPlan !== undefined;
  const tabs = useMemo((): TabEntry[] => {
    const tab = (on: unknown, entry: TabEntry): TabEntry[] => (on ? [entry] : []);
    const offers = (value: LabResponseTab) => !offered || offered.includes(value);
    return [
      ...tab(subscription && offers('events'), {
        value: 'events',
        label: labels.tabEvents,
        icon: 'broadcast',
      }),
      ...tab(offers('table'), { value: 'table', label: labels.tabTable, icon: 'table' }),
      ...tab(offers('json'), { value: 'json', label: labels.tabJson, icon: 'brackets-curly' }),
      ...tab(exchange && offers('headers'), {
        value: 'headers',
        label: labels.tabHeaders,
        icon: 'list-dashes',
      }),
      ...tab(hasPlan, { value: 'plan', label: labels.tabPlan, icon: 'tree-structure' }),
      ...tab(hasPreflight, { value: 'preflight', label: labels.tabPreflight, icon: 'lightning' }),
    ];
  }, [exchange, subscription, hasPreflight, hasPlan, labels, offered]);
  let view = chosenView;
  if (subscription && !pickedWhileSubscribed) view = 'events';
  if (view === 'preflight' && !hasPreflight) view = 'table';
  if (view === 'plan' && !queryPlan) view = 'table';
  if (view === 'events' && !subscription) view = 'table';
  if (view === 'headers' && !exchange) view = 'table';
  if (!tabs.some(entry => entry.value === view))
    view = (tabs[0]?.value as View | undefined) ?? view;
  const instanceAttr = useInstanceAttr();
  const copy = useCopy(labels.copyFailed);

  const result = useMemo(() => parseResponse(response), [response]);
  // Built only for the view that shows them: a stream's events each replace the response.
  const tabled = view === 'table' && status !== 'error';
  const sections = useMemo(
    () => (tabled ? responseSections(result, labels) : NO_SECTIONS),
    [tabled, result, labels],
  );
  const errors = errorCount(result);
  const plan = useMemo(() => planOf(result), [result]);
  // The size the endpoint says it sent. When it does not say, as for a response sent in parts or
  // one that never left the browser, the size of the response without the spaces it is shown with.
  const sent = Number(exchange?.responseHeaders['content-length']);
  const streams = subscription !== undefined;
  const size = useMemo(() => {
    if (Number.isFinite(sent) && sent > 0) return sent;
    // A subscription shows how many events it got, not a size.
    if (streams || result === undefined) return undefined;
    return new Blob([JSON.stringify(result)]).size;
  }, [result, sent, streams]);
  const showsPlan = view === 'plan' && status !== 'error' && plan !== undefined;
  // Full screen belongs to the diagram. Picking another view ends it in the store. This catches
  // the plan going away under it, as when another document comes on screen.
  useEffect(() => {
    if (planFullScreen && !showsPlan) setPlanFullScreen(false);
  }, [planFullScreen, showsPlan, setPlanFullScreen]);
  const running = status === 'fetching' || status === 'streaming';
  const [term, setTerm] = useState('');
  // Searched once per key typed, for the rows and for the count over them.
  const foundRows = useMemo(
    () => sections.map(section => findRows(section.rows, term)),
    [sections, term],
  );

  let state: { tone: StatusProps['tone']; label: string; listening?: true } | undefined;
  if (preflight?.test) {
    if (preflight.state === 'running') state = { tone: 'info', label: labels.testing };
    else if (preflight.state === 'passed') state = { tone: 'success', label: labels.testPassed };
    else if (preflight.state === 'failed') state = { tone: 'danger', label: labels.testFailed };
    else state = { tone: 'neutral', label: labels.stopped };
  } else if (subscription === 'listening') {
    state = { tone: 'info', label: labels.listening, listening: true };
  } else if (subscription === 'stopped') state = { tone: 'neutral', label: labels.stopped };
  else if (subscription === 'disconnected') {
    state = { tone: 'danger', label: labels.disconnected };
  } else if (running) state = { tone: 'info', label: labels.running };
  else if (status === 'error') {
    state = {
      tone: 'danger',
      label: errorKind === 'not-sent' ? labels.notSent : labels.noResponse,
    };
  } else {
    const errorLabel = labels.errors(errors);
    const failed = exchange !== undefined && (exchange.status < 200 || exchange.status > 299);
    if (exchange) {
      state = {
        tone: failed ? 'danger' : errors > 0 ? 'warning' : 'success',
        label:
          errors > 0
            ? labels.statusAndErrors(exchange.status, errorLabel)
            : String(exchange.status),
      };
    } else if (errors > 0) state = { tone: 'warning', label: errorLabel };
    else if (mocked) state = { tone: 'neutral', label: labels.mock };
  }

  let body;
  let find;
  if (view === 'preflight') {
    body = (
      <>
        <ResponsePreflight run={preflight} logs={preflightLogs} labels={labels} />
        {preflightFailed ? (
          <PaneMessage
            title={labels.preflightStoppedTitle}
            body={labels.preflightStoppedBody(operationName)}
            action={
              <ActionLink
                kind="inline"
                action={{ label: labels.openPreflight, onClick: () => setPreflightOpen(true) }}
              />
            }
          />
        ) : null}
      </>
    );
  } else if (status === 'error') {
    body =
      errorKind === 'not-sent' ? (
        <PaneMessage title={labels.notSentTitle} body={error ?? ''} />
      ) : (
        <PaneMessage
          title={labels.noAnswerTitle}
          body={labels.noAnswerBody}
          detail={error}
          action={cors?.help ? <ActionLink kind="inline" action={cors.help} /> : undefined}
        />
      );
  } else if (view === 'events') {
    body = (
      <>
        {subscription === 'disconnected' ? (
          <div className={responsePaneStyles.disconnected}>
            <PaneMessage
              title={labels.closedTitle}
              body={labels.closedBody}
              detail={error}
              action={
                <ActionLink
                  kind="inline"
                  action={{ label: labels.reconnect, onClick: () => void execute() }}
                />
              }
            />
          </div>
        ) : null}
        {events.length === 0 && subscription === 'listening' ? (
          <PaneMessage title={labels.waitingTitle} body={labels.waitingBody} />
        ) : (
          <ResponseEvents events={events} onClear={clearEvents} labels={labels} />
        )}
      </>
    );
  } else if (view === 'headers' && exchange) {
    body = <ResponseHeaders exchange={exchange} labels={labels} />;
  } else if (response === '') {
    body = running ? (
      <SkeletonBars label={labels.waiting} bars={SKELETON_BARS} look="result" />
    ) : activeDocumentId === undefined ? (
      <PaneMessage body={labels.noDocumentBody} />
    ) : (
      <PaneMessage title={labels.emptyTitle} body={labels.emptyBody} />
    );
  } else if (view === 'plan') {
    body = plan ? (
      <QueryPlan plan={plan} />
    ) : (
      <PaneMessage
        title={labels.noPlanTitle}
        body={labels.noPlanBody}
        action={queryPlan?.help ? <ActionLink kind="inline" action={queryPlan.help} /> : undefined}
      />
    );
  } else if (view === 'json') {
    body = (
      <ResponseJson response={response} result={result} name={operationName} labels={labels} />
    );
  } else {
    body = (
      <>
        {sections.map((section, index) => (
          <ResponseSectionItem
            key={section.title}
            {...section}
            found={foundRows[index] ?? section.rows}
            labels={labels}
          />
        ))}
        <div className={responsePaneStyles.actions}>
          <ActionLink
            kind="inline"
            action={{
              label: labels.copyAsJson,
              onClick: () => copy(response, labels.copiedResponse),
            }}
          />
        </div>
      </>
    );
    if (sections.some(section => section.rows.length > LONG_TABLE)) {
      const total = sections.reduce((sum, section) => sum + section.rows.length, 0);
      const found = foundRows.reduce((sum, rows) => sum + rows.length, 0);
      find = (
        <div className={responsePaneStyles.find}>
          <SearchField
            variant="raised"
            label={labels.findLabel}
            clearLabel={labels.findClear}
            placeholder={labels.findPlaceholder}
            value={term}
            count={term.trim() === '' ? undefined : labels.findCount(found, total)}
            onValueChange={setTerm}
          />
        </div>
      );
    }
  }

  const showsEditor = (status !== 'error' && response !== '' && view === 'json') || showsPlan;

  return (
    <Pane {...instanceAttr} label={labels.region}>
      <PaneHead kind="response">
        <Tabs
          variant="icon"
          aria-label={labels.viewsLabel}
          tabs={tabs}
          value={view}
          onValueChange={value => setResponseView(value as View)}
        />
        <div className={responsePaneStyles.spacer} />
        {/* Always in the page, so a screen reader reads the state out when a run ends. The
            listening clock ticks every second, so it stays outside and only its word is read. */}
        <div role="status" className={responsePaneStyles.announced}>
          {state?.listening ? (
            <span className={responsePaneStyles.unseen}>{state.label}</span>
          ) : state ? (
            <Status tone={state.tone}>{state.label}</Status>
          ) : null}
        </div>
        {state?.listening ? (
          <ListeningStatus since={subscriptionStartedAt} labels={labels} />
        ) : null}
        {subscription && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>
            {labels.eventCount(events.length + eventsDropped)}
          </div>
        ) : durationMs !== undefined && status !== 'error' && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>
            {labels.meta(
              labels.duration(durationMs),
              size === undefined || response === '' ? undefined : byteSize(size),
            )}
          </div>
        ) : null}
      </PaneHead>
      {mocked && status !== 'error' ? <PaneNote>{labels.mockNote}</PaneNote> : null}
      {showsEditor ? (
        <div className={responsePaneStyles.editor}>{body}</div>
      ) : (
        <div className={responsePaneStyles.view}>
          <ScrollArea>{body}</ScrollArea>
        </div>
      )}
      {find}
    </Pane>
  );
};
