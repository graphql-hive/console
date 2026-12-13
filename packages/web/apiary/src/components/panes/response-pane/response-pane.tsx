import { useMemo, useState } from 'react';
import {
  ActionLink,
  DenseTable,
  Status,
  Tabs,
  type StatusProps,
  type TabEntry,
} from '@graphql-hive/honeycomb-primitives';
import { useAppStore } from '../../../state';
import { useInstanceAttr } from '../../../state/instance-id';
import { Editor } from '../../bricks/editor/editor';
import { copyText } from '../copy-text';
import { responseSections, type ResponseSection } from './response-sections';
import { responsePaneStyles } from './response-pane.css';

type View = 'table' | 'json';

const views: TabEntry[] = [
  { value: 'table', label: 'Table', icon: 'table' },
  { value: 'json', label: 'JSON', icon: 'brackets-curly' },
];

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

  const [view, setView] = useState<View>('table');
  const instanceAttr = useInstanceAttr();

  const result = useMemo(() => parse(response), [response]);
  const sections = useMemo(() => responseSections(result), [result]);
  const errors = errorCount(result);
  const running = status === 'fetching' || status === 'streaming';

  let state: { tone: StatusProps['tone']; label: string } | undefined;
  if (running) state = { tone: 'info', label: 'Running' };
  else if (status === 'error') {
    state = { tone: 'danger', label: errorKind === 'not-sent' ? 'Not sent' : 'No response' };
  } else if (errors > 0) {
    state = { tone: 'warning', label: errors === 1 ? '1 error' : `${errors} errors` };
  }

  let body;
  if (status === 'error') {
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
            action={{ label: 'Copy as JSON', onClick: () => copyText(response) }}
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
          tabs={views}
          value={view}
          onValueChange={value => setView(value as View)}
        />
        <div className={responsePaneStyles.spacer} />
        {state ? <Status tone={state.tone}>{state.label}</Status> : null}
        {durationMs !== undefined && status !== 'error' ? (
          <div className={responsePaneStyles.meta}>{duration(durationMs)}</div>
        ) : null}
      </div>
      <div className={showsEditor ? responsePaneStyles.editor : responsePaneStyles.view}>
        {body}
      </div>
    </div>
  );
};
