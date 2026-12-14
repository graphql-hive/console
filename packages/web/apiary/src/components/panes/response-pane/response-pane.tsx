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
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { HttpExchange, PreflightLog, PreflightRun, SubscriptionEvent } from '../../../store';
import { useCopy } from '../copy-text';
import { byteSize } from './json-folds';
import { planOf } from './query-plan/plan';
import { QueryPlan } from './query-plan/query-plan';
import { ResponseJson } from './response-json';
import { eventsTable, findRows, responseSections, type ResponseSection } from './response-sections';
import { responsePaneStyles } from './response-pane.css';

type View = 'table' | 'json' | 'headers' | 'events' | 'plan' | 'preflight';

const views: TabEntry[] = [
  { value: 'table', label: 'Table', icon: 'table' },
  { value: 'json', label: 'JSON', icon: 'brackets-curly' },
];

const headersView: TabEntry = { value: 'headers', label: 'Headers', icon: 'list-dashes' };
const eventsView: TabEntry = { value: 'events', label: 'Events', icon: 'broadcast' };
const planView: TabEntry = { value: 'plan', label: 'Query plan', icon: 'tree-structure' };
const preflightView: TabEntry = { value: 'preflight', label: 'Preflight', icon: 'lightning' };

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
}: {
  events: readonly SubscriptionEvent[];
  onClear: () => void;
}) => {
  const copy = useCopy();
  const { title, columns, rows } = useMemo(() => eventsTable(events, time), [events]);
  return (
    <section>
      <div className={responsePaneStyles.sectionHead}>
        <div className={responsePaneStyles.sectionTitle}>{title}</div>
        <div className={responsePaneStyles.sectionDetail}>one row per event, newest first</div>
      </div>
      <DenseTable
        label="Events"
        columns={columns}
        rows={rows}
        windowed={rows.length > LONG_TABLE}
      />
      <div className={responsePaneStyles.actions}>
        <ActionLink
          kind="inline"
          action={{
            label: 'Copy events as JSON',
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
                'Copied the events as JSON',
              ),
          }}
        />
        <ActionLink kind="inline" action={{ label: 'Clear', onClick: onClear }} />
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
const ListeningStatus = ({ since }: { since: number | undefined }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <Status tone="info">
      {since === undefined ? 'Listening' : `Listening, ${elapsed(now - since)}`}
    </Status>
  );
};

const logColumns: DenseTableColumn[] = [
  { key: 'time', header: 'Time', width: 86 },
  { key: 'message', header: 'Message' },
];

const runDetail = (run: PreflightRun | undefined) => {
  if (!run) return 'has not run yet';
  if (run.state === 'running') return 'running';
  const took = run.durationMs === undefined ? '' : ` ${duration(run.durationMs)}`;
  if (run.state === 'passed') return `finished in${took}`;
  return run.state === 'failed' ? `failed after${took}` : `stopped after${took}`;
};

// What the preflight script logged before this run, oldest first.
const ResponsePreflight = ({
  run,
  logs,
}: {
  run: PreflightRun | undefined;
  logs: readonly PreflightLog[];
}) => (
  <section>
    <div className={responsePaneStyles.sectionHead}>
      <div className={responsePaneStyles.sectionTitle}>Preflight</div>
      <div className={responsePaneStyles.sectionDetail}>{runDetail(run)}</div>
    </div>
    <DenseTable
      label="Preflight log"
      columns={logColumns}
      windowed={logs.length > LONG_TABLE}
      rows={logs.map((log, index) => {
        const message = log.line === undefined ? log.message : `${log.message} (line ${log.line})`;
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

const headerColumns: DenseTableColumn[] = [
  { key: 'name', header: 'Name', width: 140 },
  { key: 'value', header: 'Value' },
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

const ResponseSkeleton = () => (
  <div role="status" aria-label="Waiting for the response" className={responsePaneStyles.skeleton}>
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
}: ResponseSection & { term: string }) => {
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
        <div className={responsePaneStyles.sectionEmpty}>No row has this text.</div>
      ) : null}
    </section>
  );
};

const HeadersSection = ({ title, headers }: { title: string; headers: Record<string, string> }) => {
  const count = Object.keys(headers).length;
  return (
    <section>
      <div className={responsePaneStyles.sectionHead}>
        <div className={responsePaneStyles.sectionTitle}>{title}</div>
        <div className={responsePaneStyles.sectionDetail}>
          {count === 1 ? '1 header' : `${count} headers`}
        </div>
      </div>
      <DenseTable label={title} columns={headerColumns} rows={headerRows(headers)} />
    </section>
  );
};

const ResponseHeaders = ({ exchange }: { exchange: HttpExchange }) => {
  const copy = useCopy();
  return (
    <>
      <HeadersSection title="Response headers" headers={exchange.responseHeaders} />
      <HeadersSection title="Request headers" headers={exchange.requestHeaders} />
      <div className={responsePaneStyles.actions}>
        <ActionLink
          kind="inline"
          action={{
            label: 'Copy as JSON',
            onClick: () =>
              copy(
                JSON.stringify(
                  { response: exchange.responseHeaders, request: exchange.requestHeaders },
                  null,
                  2,
                ),
                'Copied the headers as JSON',
              ),
          }}
        />
      </div>
    </>
  );
};

export type ResponsePaneProps = {
  /**
   * Adds the Query plan tab, for a target whose gateway can send its plan with the response.
   * `help` is where to read how to turn that on.
   */
  queryPlan?: { help?: LinkAction };
};

/**
 * The response to the last run. The head holds the views as icon tabs, then the state and timing
 * of the run; under it is the response as tables or as JSON, or a short message when there is none.
 */
export const ResponsePane = ({ queryPlan }: ResponsePaneProps = {}) => {
  const response = useAppStore.use.response();
  const status = useAppStore.use.status();
  const error = useAppStore.use.error();
  const errorKind = useAppStore.use.errorKind();
  const durationMs = useAppStore.use.durationMs();
  const exchange = useAppStore.use.exchange();
  const subscription = useAppStore.use.subscription();
  const events = useAppStore.use.events();
  const clearEvents = useAppStore.use.clearEvents();
  const subscriptionStartedAt = useAppStore.use.subscriptionStartedAt();
  const planFullScreen = useAppStore.use.queryPlanFullScreen();
  const setPlanFullScreen = useAppStore.use.setQueryPlanFullScreen();
  const execute = useAppStore.use.execute();
  const operationName = useAppStore.use.operationName();
  const preflightEnabled = useAppStore.use.preflightEnabled();
  const preflight = useAppStore.use.preflight();
  const preflightLogs = useAppStore.use.preflightLogs();
  const setPreflightOpen = useAppStore.use.setPreflightOpen();

  const [chosenView, setView] = useState<View>('table');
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
    setView('preflight');
    setPickedWhileSubscribed(true);
  }, [bringPreflight, preflight?.test]);
  let view = chosenView;
  if (subscription && !pickedWhileSubscribed) view = 'events';
  if (view === 'preflight' && !hasPreflight) view = 'table';
  if (view === 'plan' && !queryPlan) view = 'table';
  if (view === 'events' && !subscription) view = 'table';
  if (view === 'headers' && !exchange) view = 'table';
  const tabs = useMemo(
    () => [
      ...(subscription ? [eventsView] : []),
      ...views,
      ...(exchange ? [headersView] : []),
      ...(queryPlan ? [planView] : []),
      ...(hasPreflight ? [preflightView] : []),
    ],
    [exchange, subscription, hasPreflight, queryPlan !== undefined],
  );
  const instanceAttr = useInstanceAttr();
  const copy = useCopy();

  const result = useMemo(() => parse(response), [response]);
  const sections = useMemo(() => responseSections(result), [result]);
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

  let state: { tone: StatusProps['tone']; label: string } | undefined;
  if (preflight?.test) {
    if (preflight.state === 'running') state = { tone: 'info', label: 'Testing' };
    else if (preflight.state === 'passed') state = { tone: 'success', label: 'Test passed' };
    else if (preflight.state === 'failed') state = { tone: 'danger', label: 'Test failed' };
    else state = { tone: 'neutral', label: 'Stopped' };
  } else if (subscription === 'listening') state = { tone: 'info', label: 'Listening' };
  else if (subscription === 'stopped') state = { tone: 'neutral', label: 'Stopped' };
  else if (subscription === 'disconnected') state = { tone: 'danger', label: 'Disconnected' };
  else if (running) state = { tone: 'info', label: 'Running' };
  else if (status === 'error') {
    state = { tone: 'danger', label: errorKind === 'not-sent' ? 'Not sent' : 'No response' };
  } else {
    const errorLabel = errors === 1 ? '1 error' : `${errors} errors`;
    const failed = exchange !== undefined && (exchange.status < 200 || exchange.status > 299);
    if (exchange) {
      state = {
        tone: failed ? 'danger' : errors > 0 ? 'warning' : 'success',
        label: errors > 0 ? `${exchange.status}, ${errorLabel}` : String(exchange.status),
      };
    } else if (errors > 0) state = { tone: 'warning', label: errorLabel };
  }

  let body;
  let find;
  if (view === 'preflight') {
    body = (
      <>
        <ResponsePreflight run={preflight} logs={preflightLogs} />
        {preflightFailed ? (
          <ResponseMessage
            title="The operation was not sent."
            body={`The preflight script stopped with an error, so Lab did not send ${operationName ?? 'the operation'}. Fix the script, or turn Preflight off to run without it.`}
            action={{ label: 'Open the preflight script', onClick: () => setPreflightOpen(true) }}
          />
        ) : null}
      </>
    );
  } else if (status === 'error') {
    body =
      errorKind === 'not-sent' ? (
        <ResponseMessage title="Not sent." body={error ?? ''} />
      ) : (
        <ResponseMessage
          title="The endpoint did not answer."
          body="It may be down, or it may not allow requests from this address (CORS). Your browser sends the request, so the endpoint has to allow it."
          detail={error}
        />
      );
  } else if (view === 'events') {
    body = (
      <>
        {subscription === 'disconnected' ? (
          <div className={responsePaneStyles.disconnected}>
            <ResponseMessage
              title="The endpoint closed the connection."
              body="The events received so far are kept below."
              detail={error}
              action={{ label: 'Reconnect', onClick: () => void execute() }}
            />
          </div>
        ) : null}
        {events.length === 0 && subscription === 'listening' ? (
          <ResponseMessage
            title="Waiting for the first event."
            body="The subscription is open. Events show here as they arrive, newest first."
          />
        ) : (
          <ResponseEvents events={events} onClear={clearEvents} />
        )}
      </>
    );
  } else if (view === 'headers' && exchange) {
    body = <ResponseHeaders exchange={exchange} />;
  } else if (response === '') {
    body = running ? (
      <ResponseSkeleton />
    ) : (
      <ResponseMessage
        title="Nothing has run yet."
        body="Run the operation to see its response here."
      />
    );
  } else if (view === 'plan') {
    body = plan ? (
      <QueryPlan plan={plan} />
    ) : (
      <ResponseMessage
        title="This response has no query plan."
        body="A query plan shows how the gateway split the operation across subgraphs. Hive Gateway and Hive Router can send one with each response."
        action={queryPlan?.help}
      />
    );
  } else if (view === 'json') {
    body = <ResponseJson response={response} result={result} name={operationName} />;
  } else {
    body = (
      <>
        {sections.map(section => (
          <ResponseSectionItem key={section.title} {...section} term={term} />
        ))}
        <div className={responsePaneStyles.actions}>
          <ActionLink
            kind="inline"
            action={{
              label: 'Copy as JSON',
              onClick: () => copy(response, 'Copied the response as JSON'),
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
            label="Find in the table"
            clearLabel="Clear"
            placeholder="Find in the table"
            value={term}
            count={term.trim() === '' ? undefined : `${found} of ${total}`}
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
          aria-label="Response views"
          tabs={tabs}
          value={view}
          onValueChange={value => {
            setView(value as View);
            setPickedWhileSubscribed(true);
          }}
        />
        <div className={responsePaneStyles.spacer} />
        {state?.label === 'Listening' ? (
          <ListeningStatus since={subscriptionStartedAt} />
        ) : state ? (
          <Status tone={state.tone}>{state.label}</Status>
        ) : null}
        {subscription && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>
            {events.length === 1 ? '1 event' : `${events.length} events`}
          </div>
        ) : durationMs !== undefined && status !== 'error' && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>
            {duration(durationMs)}
            {size === undefined || response === '' ? '' : ` · ${byteSize(size)}`}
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
