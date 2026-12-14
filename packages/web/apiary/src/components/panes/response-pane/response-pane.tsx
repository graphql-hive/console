import { useEffect, useMemo, useState } from 'react';
import {
  ActionLink,
  DenseTable,
  ScrollArea,
  SearchField,
  Status,
  Tabs,
  type DenseTableColumn,
  type DenseTableRow,
  type LinkAction,
  type StatusProps,
  type TabEntry,
} from '@graphql-hive/honeycomb-primitives';
import { useLabels } from '../../../labels/use-labels';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { HttpExchange, PreflightLog, PreflightRun, SubscriptionEvent } from '../../../store';
import { useCopy } from '../copy-text';
import { byteSize } from './json-folds';
import { planOf } from './query-plan/plan';
import { QueryPlan } from './query-plan/query-plan';
import { ResponseJson } from './response-json';
import type { ResponsePaneLabels } from './response-pane.labels';
import { eventsTable, findRows, responseSections, type ResponseSection } from './response-sections';
import { responsePaneStyles } from './response-pane.css';

type View = 'table' | 'json' | 'headers' | 'events' | 'plan' | 'preflight';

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
    <section>
      <div className={responsePaneStyles.sectionHead}>
        <div className={responsePaneStyles.sectionTitle}>{title}</div>
        <div className={responsePaneStyles.sectionDetail}>{labels.eventsDetail}</div>
      </div>
      <DenseTable
        label={labels.eventsLabel}
        columns={columns}
        rows={rows}
        windowed={rows.length > LONG_TABLE}
      />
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
    </section>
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
  const took = run.durationMs === undefined ? undefined : duration(run.durationMs);
  if (run.state === 'passed') return labels.preflightFinished(took);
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
  <section>
    <div className={responsePaneStyles.sectionHead}>
      <div className={responsePaneStyles.sectionTitle}>{labels.preflightTitle}</div>
      <div className={responsePaneStyles.sectionDetail}>{runDetail(run, labels)}</div>
    </div>
    <DenseTable
      label={labels.preflightLog}
      columns={logColumns(labels)}
      windowed={logs.length > LONG_TABLE}
      rows={logs.map((log, index) => {
        const message =
          log.line === undefined ? log.message : labels.logLine(log.message, log.line);
        return {
          key: String(index),
          cells: {
            time: time(log.at),
            message: log.level === 'error' ? { kind: 'error', value: message } : message,
          },
        };
      })}
    />
  </section>
);

const headerColumns = (labels: ResponsePaneLabels): DenseTableColumn[] => [
  { key: 'name', header: labels.nameColumn, width: 140 },
  { key: 'value', header: labels.valueColumn },
];

const headerRows = (headers: Record<string, string>): DenseTableRow[] =>
  Object.entries(headers).map(([name, value]) => ({ key: name, cells: { name, value } }));

const skeletonBars = [1, 2, 3, 4, 5, 6] as const;

const parse = (response: string): unknown => {
  try {
    return JSON.parse(response);
  } catch {
    return undefined;
  }
};

const duration = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

const errorCount = (result: unknown): number => {
  const errors = (result as { errors?: unknown } | undefined)?.errors;
  return Array.isArray(errors) ? errors.length : 0;
};

const ResponseMessage = ({
  title,
  body,
  detail,
  action,
}: {
  title: string;
  body: string;
  detail?: string;
  /** A way on from the message, as a link under it. */
  action?: LinkAction;
}) => (
  <div className={responsePaneStyles.message}>
    <div className={responsePaneStyles.messageTitle}>{title}</div>
    <div className={responsePaneStyles.messageBody}>{body}</div>
    {detail ? <div className={responsePaneStyles.messageDetail}>{detail}</div> : null}
    {action ? <ActionLink kind="inline" action={action} /> : null}
  </div>
);

const ResponseSkeleton = ({ labels }: { labels: ResponsePaneLabels }) => (
  <div role="status" aria-label={labels.waiting} className={responsePaneStyles.skeleton}>
    {skeletonBars.map(bar => (
      <div key={bar} className={responsePaneStyles.skeletonBar[bar]} />
    ))}
  </div>
);

// A table this long draws only the rows on screen, and gives the view its Find bar.
const LONG_TABLE = 20;

const ResponseSectionItem = ({
  title,
  detail,
  columns,
  rows,
  term,
  labels,
}: ResponseSection & { term: string; labels: ResponsePaneLabels }) => {
  const found = useMemo(() => findRows(rows, term), [rows, term]);

  return (
    <section>
      <div className={responsePaneStyles.sectionHead}>
        <div className={responsePaneStyles.sectionTitle}>{title}</div>
        <div className={responsePaneStyles.sectionDetail}>{detail}</div>
      </div>
      <DenseTable
        label={title}
        columns={columns}
        rows={found}
        windowed={rows.length > LONG_TABLE}
      />
      {rows.length > 0 && found.length === 0 ? (
        <div className={responsePaneStyles.sectionEmpty}>{labels.noMatchingRow}</div>
      ) : null}
    </section>
  );
};

const HeadersSection = ({
  title,
  headers,
  labels,
}: {
  title: string;
  headers: Record<string, string>;
  labels: ResponsePaneLabels;
}) => {
  const count = Object.keys(headers).length;
  return (
    <section>
      <div className={responsePaneStyles.sectionHead}>
        <div className={responsePaneStyles.sectionTitle}>{title}</div>
        <div className={responsePaneStyles.sectionDetail}>{labels.headerCount(count)}</div>
      </div>
      <DenseTable label={title} columns={headerColumns(labels)} rows={headerRows(headers)} />
    </section>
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
        headers={exchange.responseHeaders}
        labels={labels}
      />
      <HeadersSection
        title={labels.requestHeaders}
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

export type ResponsePaneProps = {
  /** Strings for this placement, over the provider's. */
  labels?: Partial<ResponsePaneLabels>;
};

/**
 * The response to the last run. The head holds the views as icon tabs, then the state and timing
 * of the run; under it is the response as tables or as JSON, or a short message when there is none.
 * The Query plan tab is there when the host's `data.queryPlan` says the gateway can send one.
 */
export const ResponsePane = ({ labels: own }: ResponsePaneProps = {}) => {
  const labels = useLabels('responsePane', own);
  const { queryPlan } = useAppStore.use.data();
  const {
    response,
    status,
    error,
    errorKind,
    durationMs,
    exchange,
    subscription,
    events,
    clearEvents,
    subscriptionStartedAt,
    queryPlanFullScreen: planFullScreen,
    setQueryPlanFullScreen: setPlanFullScreen,
    execute,
    operationName,
    preflightEnabled,
    preflight,
    preflightLogs,
    setPreflightOpen,
  } = useAppStore.pick(
    'response',
    'status',
    'error',
    'errorKind',
    'durationMs',
    'exchange',
    'subscription',
    'events',
    'clearEvents',
    'subscriptionStartedAt',
    'queryPlanFullScreen',
    'setQueryPlanFullScreen',
    'execute',
    'operationName',
    'preflightEnabled',
    'preflight',
    'preflightLogs',
    'setPreflightOpen',
  );

  const [chosenView, setChosenView] = useState<View>('table');
  // A run with no HTTP exchange has no headers to show, so the tab goes and the view falls back.
  // A subscription shows its events first. Without one the Events tab goes, and the view falls back.
  const [pickedWhileSubscribed, setPickedWhileSubscribed] = useState(false);
  useEffect(() => setPickedWhileSubscribed(false), [subscription === undefined]);
  // The Preflight tab is there while Preflight is on, and after a Test. A Test and a failed script
  // bring it to the front.
  const hasPreflight = preflightEnabled || preflight !== undefined;
  const preflightFailed = status === 'error' && preflight?.state === 'failed' && !preflight.test;
  const bringPreflight =
    preflight !== undefined && (preflight.test || preflight.state === 'failed');
  useEffect(() => {
    if (!bringPreflight) return;
    setChosenView('preflight');
    setPickedWhileSubscribed(true);
  }, [bringPreflight, preflight?.test]);
  let view = chosenView;
  if (subscription && !pickedWhileSubscribed) view = 'events';
  if (view === 'preflight' && !hasPreflight) view = 'table';
  if (view === 'plan' && !queryPlan) view = 'table';
  if (view === 'events' && !subscription) view = 'table';
  if (view === 'headers' && !exchange) view = 'table';
  const tabs = useMemo((): TabEntry[] => {
    const tab = (on: unknown, entry: TabEntry): TabEntry[] => (on ? [entry] : []);
    return [
      ...tab(subscription, { value: 'events', label: labels.tabEvents, icon: 'broadcast' }),
      { value: 'table', label: labels.tabTable, icon: 'table' },
      { value: 'json', label: labels.tabJson, icon: 'brackets-curly' },
      ...tab(exchange, { value: 'headers', label: labels.tabHeaders, icon: 'list-dashes' }),
      ...tab(queryPlan, { value: 'plan', label: labels.tabPlan, icon: 'tree-structure' }),
      ...tab(hasPreflight, { value: 'preflight', label: labels.tabPreflight, icon: 'lightning' }),
    ];
  }, [exchange, subscription, hasPreflight, queryPlan !== undefined, labels]);
  const instanceAttr = useInstanceAttr();
  const copy = useCopy(labels.copyFailed);

  const result = useMemo(() => parse(response), [response]);
  const sections = useMemo(() => responseSections(result, labels), [result, labels]);
  const errors = errorCount(result);
  const plan = useMemo(() => planOf(result), [result]);
  // The size the endpoint says it sent. When it does not say, as for a response sent in parts or
  // one that never left the browser, the size of the response without the spaces it is shown with.
  const sent = Number(exchange?.responseHeaders['content-length']);
  const size = useMemo(() => {
    if (Number.isFinite(sent) && sent > 0) return sent;
    return result === undefined ? undefined : new Blob([JSON.stringify(result)]).size;
  }, [result, sent]);
  const showsPlan = view === 'plan' && status !== 'error' && plan !== undefined;
  // Full screen belongs to the diagram, so it ends when the diagram is not what is shown.
  useEffect(() => {
    if (planFullScreen && !showsPlan) setPlanFullScreen(false);
  }, [planFullScreen, showsPlan, setPlanFullScreen]);
  const running = status === 'fetching' || status === 'streaming';
  const [term, setTerm] = useState('');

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
  }

  let body;
  let find;
  if (view === 'preflight') {
    body = (
      <>
        <ResponsePreflight run={preflight} logs={preflightLogs} labels={labels} />
        {preflightFailed ? (
          <ResponseMessage
            title={labels.preflightStoppedTitle}
            body={labels.preflightStoppedBody(operationName)}
            action={{ label: labels.openPreflight, onClick: () => setPreflightOpen(true) }}
          />
        ) : null}
      </>
    );
  } else if (status === 'error') {
    body =
      errorKind === 'not-sent' ? (
        <ResponseMessage title={labels.notSentTitle} body={error ?? ''} />
      ) : (
        <ResponseMessage title={labels.noAnswerTitle} body={labels.noAnswerBody} detail={error} />
      );
  } else if (view === 'events') {
    body = (
      <>
        {subscription === 'disconnected' ? (
          <div className={responsePaneStyles.disconnected}>
            <ResponseMessage
              title={labels.closedTitle}
              body={labels.closedBody}
              detail={error}
              action={{ label: labels.reconnect, onClick: () => void execute() }}
            />
          </div>
        ) : null}
        {events.length === 0 && subscription === 'listening' ? (
          <ResponseMessage title={labels.waitingTitle} body={labels.waitingBody} />
        ) : (
          <ResponseEvents events={events} onClear={clearEvents} labels={labels} />
        )}
      </>
    );
  } else if (view === 'headers' && exchange) {
    body = <ResponseHeaders exchange={exchange} labels={labels} />;
  } else if (response === '') {
    body = running ? (
      <ResponseSkeleton labels={labels} />
    ) : (
      <ResponseMessage title={labels.emptyTitle} body={labels.emptyBody} />
    );
  } else if (view === 'plan') {
    body = plan ? (
      <QueryPlan plan={plan} />
    ) : (
      <ResponseMessage
        title={labels.noPlanTitle}
        body={labels.noPlanBody}
        action={queryPlan?.help}
      />
    );
  } else if (view === 'json') {
    body = (
      <ResponseJson response={response} result={result} name={operationName} labels={labels} />
    );
  } else {
    body = (
      <>
        {sections.map(section => (
          <ResponseSectionItem key={section.title} {...section} term={term} labels={labels} />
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
      const found = sections.reduce((sum, section) => sum + findRows(section.rows, term).length, 0);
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
    <div {...instanceAttr} className={responsePaneStyles.container}>
      <div className={responsePaneStyles.head}>
        <Tabs
          variant="icon"
          aria-label={labels.viewsLabel}
          tabs={tabs}
          value={view}
          onValueChange={value => {
            setChosenView(value as View);
            setPickedWhileSubscribed(true);
          }}
        />
        <div className={responsePaneStyles.spacer} />
        {state?.listening ? (
          <ListeningStatus since={subscriptionStartedAt} labels={labels} />
        ) : state ? (
          <Status tone={state.tone}>{state.label}</Status>
        ) : null}
        {subscription && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>{labels.eventCount(events.length)}</div>
        ) : durationMs !== undefined && status !== 'error' && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>
            {labels.meta(
              duration(durationMs),
              size === undefined || response === '' ? undefined : byteSize(size),
            )}
          </div>
        ) : null}
      </div>
      {showsEditor ? (
        <div className={responsePaneStyles.editor}>{body}</div>
      ) : (
        <div className={responsePaneStyles.view}>
          <ScrollArea>{body}</ScrollArea>
        </div>
      )}
      {find}
    </div>
  );
};
