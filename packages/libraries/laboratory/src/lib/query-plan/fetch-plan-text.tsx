import { useEffect, useState } from 'react';
import * as monaco from 'monaco-editor';
import { Badge } from '@/components/ui/badge';
import { pretty } from './render-fetch-plan';
import type { FetchPlan, FetchPlanCall, FetchPlanDefer, FetchPlanFetch } from './schema';

/** GraphQL, highlighted by Monaco's own tokenizer: no editor per block */
function Code(props: { code: string; label?: string }) {
  const code = pretty(props.code);
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void monaco.editor.colorize(code, 'graphql', { tabSize: 2 }).then(h => live && setHtml(h));
    return () => {
      live = false;
    };
  }, [code]);

  return (
    <div className="grid gap-1">
      {props.label && <span className="text-xs text-muted-foreground">{props.label}</span>}
      <pre className="overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-5">
        {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
      </pre>
    </div>
  );
}

function Detail(props: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="text-muted-foreground">{props.label}</span>
      <span className="font-mono break-all">{props.children}</span>
    </>
  );
}

function Section(props: {
  title: React.ReactNode;
  badges?: React.ReactNode;
  details?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="grid gap-3 rounded-lg border bg-card p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="font-mono text-sm font-medium">{props.title}</h3>
        {props.badges}
      </header>
      {props.details && (
        <div className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-xs">
          {props.details}
        </div>
      )}
      {props.children}
    </section>
  );
}

const ids = (list: number[]) => list.map(id => `[${id}]`).join(', ');

function Call(props: { call: FetchPlanCall; alias?: number }) {
  const { call } = props;
  return (
    <div className="grid gap-2">
      {props.alias != null && <span className="font-mono text-xs">_e{props.alias}</span>}
      <div className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-xs">
        <Detail label="Merge">{call.merge.join(', ')}</Detail>
        {call.context?.map(c => (
          <Detail key={c.variable} label="Context">
            ${c.variable} = {c.path} {'{'} {c.selection} {'}'}
          </Detail>
        ))}
      </div>
      <Code label="Input" code={call.representations} />
      <Code label="Output" code={call.selection} />
    </div>
  );
}

function Fetch(props: { fetch: FetchPlanFetch; defers: FetchPlanDefer[] }) {
  const { fetch } = props;
  const defer = props.defers.find(d => d.id === fetch.defer);
  const calls = fetch.calls ?? [];

  return (
    <Section
      title={`[${fetch.id}] ${fetch.subgraph}`}
      badges={
        <>
          <Badge variant="secondary">{fetch.kind}</Badge>
          {fetch.operationKind && <Badge variant="outline">{fetch.operationKind}</Badge>}
          {defer && (
            <Badge variant="outline" className="font-mono">
              {defer.label ? `defer(label: "${defer.label}")` : 'defer'}
            </Badge>
          )}
        </>
      }
      details={
        <>
          {fetch.after.length > 0 && <Detail label="Needs">{ids(fetch.after)}</Detail>}
          {fetch.merge && <Detail label="Merge">{fetch.merge}</Detail>}
          {fetch.variables.length > 0 && (
            <Detail label="Variables">{fetch.variables.map(v => `$${v}`).join(', ')}</Detail>
          )}
        </>
      }
    >
      {calls.length > 0 ? (
        calls.map((call, i) => (
          <Call key={i} call={call} alias={calls.length > 1 ? i : undefined} />
        ))
      ) : (
        <Code label="Operation" code={fetch.operation} />
      )}
    </Section>
  );
}

function Defer(props: { defer: FetchPlanDefer }) {
  const { defer } = props;
  return (
    <Section
      title={`Defer ${defer.label ? `"${defer.label}"` : `#${defer.id}`}`}
      details={
        <>
          <Detail label="Path">{defer.path}</Detail>
          <Detail label="Fetched by">{defer.fetches.length ? ids(defer.fetches) : 'none'}</Detail>
          {defer.parent != null && <Detail label="Inside">defer #{defer.parent}</Detail>}
          {defer.if && <Detail label="If">${defer.if}</Detail>}
        </>
      }
    >
      {defer.selection && <Code label="Output" code={defer.selection} />}
    </Section>
  );
}

/** Hive Router's plan as one section per fetch: its details on top, then what it sends */
export function FetchPlanText(props: { plan: FetchPlan }) {
  const { plan } = props;
  const defers = plan.defers ?? [];

  return (
    <div className="size-full overflow-auto">
      <div className="grid gap-4 p-4 pt-16">
        {plan.variables.length > 0 && (
          <Section
            title="Variables"
            details={plan.variables.map(v => (
              <Detail key={v.name} label={`$${v.name}`}>
                {v.type}
                {v.default ? ` = ${v.default}` : ''}
              </Detail>
            ))}
          />
        )}
        {plan.fetches.length === 0 && <Section title="No fetches" />}
        {plan.fetches.map(fetch => (
          <Fetch key={fetch.id} fetch={fetch} defers={defers} />
        ))}
        {defers.map(defer => (
          <Defer key={defer.id} defer={defer} />
        ))}
      </div>
    </div>
  );
}
