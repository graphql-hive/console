import { useEffect, useMemo, useState } from 'react';
import {
  ActionLink,
  DenseTable,
  Status,
  Tabs,
  type DenseTableColumn,
  type DenseTableRow,
  type StatusProps,
  type TabEntry,
} from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import type { HttpExchange, PreflightLog, PreflightRun, SubscriptionEvent } from '../../../store';
import { Editor } from '../../bricks/editor/editor';
import { useCopy } from '../copy-text';
import { eventsTable, responseSections, type ResponseSection } from './response-sections';
import { responsePaneStyles } from './response-pane.css';

type View = 'table' | 'json' | 'headers' | 'events' | 'preflight';

const views: TabEntry[] = [
  { value: 'table', label: 'Table', icon: 'table' },
  { value: 'json', label: 'JSON', icon: 'brackets-curly' },
];

const headersView: TabEntry = { value: 'headers', label: 'Headers', icon: 'list-dashes' };
const eventsView: TabEntry = { value: 'events', label: 'Events', icon: 'broadcast' };
const preflightView: TabEntry = { value: 'preflight', label: 'Preflight', icon: 'lightning' };

const clock = new Intl.DateTimeFormat('en', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const time = (at: number) => clock.format(at);

// One event per row, newest first: when it arrived, then a column per field it carried.
const ResponseEvents = ({ events }: { events: readonly SubscriptionEvent[] }) => {
  const { columns, rows } = useMemo(() => eventsTable(events, time), [events]);
  return <DenseTable label="Events" columns={columns} rows={rows} />;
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
}: {
  title: string;
  body: string;
  detail?: string;
}) => (
  <div className={responsePaneStyles.message}>
    <div className={responsePaneStyles.messageTitle}>{title}</div>
    <div className={responsePaneStyles.messageBody}>{body}</div>
    {detail ? <div className={responsePaneStyles.messageDetail}>{detail}</div> : null}
  </div>
);

const ResponseSkeleton = () => (
  <div role="status" aria-label="Waiting for the response" className={responsePaneStyles.skeleton}>
    {skeletonBars.map(bar => (
      <div key={bar} className={responsePaneStyles.skeletonBar[bar]} />
    ))}
  </div>
);

const ResponseSectionItem = ({ title, detail, columns, rows }: ResponseSection) => (
  <section>
    <div className={responsePaneStyles.sectionHead}>
      <div className={responsePaneStyles.sectionTitle}>{title}</div>
      <div className={responsePaneStyles.sectionDetail}>{detail}</div>
    </div>
    <DenseTable label={title} columns={columns} rows={rows} />
  </section>
);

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

/**
 * The response to the last run. The head holds the views as icon tabs, then the state and timing
 * of the run; under it is the response as tables or as JSON, or a short message when there is none.
 */
export const ResponsePane = () => {
  const response = useAppStore.use.response();
  const status = useAppStore.use.status();
  const error = useAppStore.use.error();
  const errorKind = useAppStore.use.errorKind();
  const durationMs = useAppStore.use.durationMs();
  const exchange = useAppStore.use.exchange();
  const subscription = useAppStore.use.subscription();
  const events = useAppStore.use.events();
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
  if (view === 'events' && !subscription) view = 'table';
  if (view === 'headers' && !exchange) view = 'table';
  const tabs = useMemo(
    () => [
      ...(subscription ? [eventsView] : []),
      ...views,
      ...(exchange ? [headersView] : []),
      ...(hasPreflight ? [preflightView] : []),
    ],
    [exchange, subscription, hasPreflight],
  );
  const instanceAttr = useInstanceAttr();
  const copy = useCopy();

  const result = useMemo(() => parse(response), [response]);
  const sections = useMemo(() => responseSections(result), [result]);
  const errors = errorCount(result);
  const running = status === 'fetching' || status === 'streaming';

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
  if (view === 'preflight') {
    body = (
      <>
        <ResponsePreflight run={preflight} logs={preflightLogs} />
        {preflightFailed ? (
          <div className={responsePaneStyles.disconnected}>
            <ResponseMessage
              title="The operation was not sent."
              body={`The preflight script stopped with an error, so Lab did not send ${operationName ?? 'the operation'}. Fix the script, or turn Preflight off to run without it.`}
            />
            <ActionLink
              kind="inline"
              action={{ label: 'Open the preflight script', onClick: () => setPreflightOpen(true) }}
            />
          </div>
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
            />
            <ActionLink
              kind="inline"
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
          <ResponseEvents events={events} />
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
  } else if (view === 'json') {
    body = <Editor language="json5" value={response} readOnly />;
  } else {
    body = (
      <>
        {sections.map(section => (
          <ResponseSectionItem key={section.title} {...section} />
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
  }

  const showsEditor = status !== 'error' && response !== '' && view === 'json';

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
        {state ? <Status tone={state.tone}>{state.label}</Status> : null}
        {durationMs !== undefined && status !== 'error' && !preflight?.test ? (
          <div className={responsePaneStyles.meta}>{duration(durationMs)}</div>
        ) : null}
      </div>
      <div className={showsEditor ? responsePaneStyles.editor : responsePaneStyles.view}>
        {body}
      </div>
    </div>
  );
};
