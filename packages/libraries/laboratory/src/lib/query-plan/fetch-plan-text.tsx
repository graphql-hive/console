import { useEffect, useMemo, useRef, useState } from 'react';
import { parse, print } from 'graphql';
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, CopyIcon } from 'lucide-react';
import * as monaco from 'monaco-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { fetchWaves, neededBy, planSummary } from './fetch-plan-model';
import type { FetchPlan, FetchPlanCall, FetchPlanDefer, FetchPlanFetch } from './schema';

/** `text` printed as GraphQL, or as it is when it doesn't parse */
function pretty(text: string): string {
  try {
    return print(parse(text));
  } catch {
    return text;
  }
}

/** One line of a selection, for a folded block */
function oneLine(code: string, max = 90): string {
  const line = code.replace(/\s+/g, ' ').trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

/** GraphQL, highlighted by Monaco's own tokenizer: no editor per block */
function Code(props: { code: string; label?: string; folded: boolean }) {
  const code = pretty(props.code);
  const [html, setHtml] = useState<string | null>(null);
  const [open, setOpen] = useState(!props.folded);
  const [copied, setCopied] = useState(false);

  // "fold all" and "unfold all" reach every block
  useEffect(() => setOpen(!props.folded), [props.folded]);

  useEffect(() => {
    let live = true;
    void monaco.editor.colorize(code, 'graphql', { tabSize: 2 }).then(h => live && setHtml(h));
    return () => {
      live = false;
    };
  }, [code]);

  const copy = () => {
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };

  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <button
          className="flex items-center gap-1 hover:text-foreground"
          onClick={() => setOpen(o => !o)}
        >
          {open ? <ChevronDownIcon className="size-3" /> : <ChevronRightIcon className="size-3" />}
          {props.label}
        </button>
        {!open && <span className="truncate font-mono opacity-70">{oneLine(props.code)}</span>}
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-5 px-1 text-xs"
          onClick={copy}
          title="Copy"
        >
          {copied ? <CheckIcon className="size-3" /> : <CopyIcon className="size-3" />}
        </Button>
      </div>
      {open && (
        <pre className="overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-xs leading-5">
          {html ? <code dangerouslySetInnerHTML={{ __html: html }} /> : <code>{code}</code>}
        </pre>
      )}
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

/** What the cards share: which fetch is hovered, and jumping to a fetch */
export interface Links {
  hovered: number | null;
  related: Set<number>;
  flashed: number | null;
  setHovered: (id: number | null) => void;
  jump: (id: number) => void;
  folded: boolean;
}

function FetchLinks(props: { ids: number[]; links: Links; plan: FetchPlan }) {
  return (
    <span className="flex flex-wrap gap-1">
      {props.ids.map(id => {
        const fetch = props.plan.fetches.find(f => f.id === id);
        return (
          <button
            key={id}
            className="rounded-sm border px-1 hover:bg-accent"
            onClick={() => props.links.jump(id)}
            onMouseEnter={() => props.links.setHovered(id)}
            onMouseLeave={() => props.links.setHovered(null)}
          >
            [{id}] {fetch?.subgraph}
          </button>
        );
      })}
    </span>
  );
}

function Call(props: { call: FetchPlanCall; alias?: number; folded: boolean }) {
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
      <Code label="Input" code={call.representations} folded={props.folded} />
      <Code label="Output" code={call.selection} folded={props.folded} />
    </div>
  );
}

export function Fetch(props: {
  fetch: FetchPlanFetch;
  defers: FetchPlanDefer[];
  plan: FetchPlan;
  dependents: number[];
  links: Links;
  cardRef: (el: HTMLElement | null) => void;
}) {
  const { fetch, links } = props;
  const defer = props.defers.find(d => d.id === fetch.defer);
  const calls = fetch.calls ?? [];
  const dimmed = links.hovered != null && !links.related.has(fetch.id);

  return (
    <section
      ref={props.cardRef}
      onMouseEnter={() => links.setHovered(fetch.id)}
      onMouseLeave={() => links.setHovered(null)}
      className={cn(
        'grid gap-3 rounded-lg border bg-card p-4 transition-opacity',
        dimmed && 'opacity-40',
        links.flashed === fetch.id && 'ring-2 ring-primary',
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="font-mono text-sm font-medium">
          [{fetch.id}] {fetch.subgraph}
        </h3>
        <Badge variant="secondary">{fetch.kind}</Badge>
        {fetch.operationKind && <Badge variant="outline">{fetch.operationKind}</Badge>}
        {defer && (
          <Badge variant="outline" className="font-mono">
            {defer.label ? `defer(label: "${defer.label}")` : 'defer'}
          </Badge>
        )}
      </header>
      <div className="grid grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-1 text-xs">
        {fetch.after.length > 0 && (
          <Detail label="Needs">
            <FetchLinks ids={fetch.after} links={links} plan={props.plan} />
          </Detail>
        )}
        {props.dependents.length > 0 && (
          <Detail label="Needed by">
            <FetchLinks ids={props.dependents} links={links} plan={props.plan} />
          </Detail>
        )}
        {fetch.merge && <Detail label="Merge">{fetch.merge}</Detail>}
        {fetch.variables.length > 0 && (
          <Detail label="Variables">{fetch.variables.map(v => `$${v}`).join(', ')}</Detail>
        )}
      </div>
      {calls.length > 0 ? (
        calls.map((call, i) => (
          <Call
            key={i}
            call={call}
            alias={calls.length > 1 ? i : undefined}
            folded={links.folded}
          />
        ))
      ) : (
        <Code label="Operation" code={fetch.operation} folded={links.folded} />
      )}
    </section>
  );
}

function Defer(props: { defer: FetchPlanDefer; plan: FetchPlan; links: Links }) {
  const { defer } = props;
  return (
    <section className="grid gap-3 rounded-lg border border-dashed bg-card p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="font-mono text-sm font-medium">
          {defer.label ? `defer(label: "${defer.label}")` : `defer #${defer.id}`}
        </h3>
        {defer.parent != null && <Badge variant="outline">inside defer #{defer.parent}</Badge>}
      </header>
      <div className="grid grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-1 text-xs">
        <Detail label="Path">{defer.path}</Detail>
        <Detail label="Fetched by">
          {defer.fetches.length ? (
            <FetchLinks ids={defer.fetches} links={props.links} plan={props.plan} />
          ) : (
            'none'
          )}
        </Detail>
        {defer.if && <Detail label="If">${defer.if}</Detail>}
      </div>
      {defer.selection && (
        <Code label="Output" code={defer.selection} folded={props.links.folded} />
      )}
    </section>
  );
}

/** Hive Router's plan, fetch by fetch, grouped by when they run */
export function FetchPlanText(props: { plan: FetchPlan }) {
  const { plan } = props;
  const defers = plan.defers ?? [];
  const waves = useMemo(() => fetchWaves(plan), [plan]);
  const dependents = useMemo(() => neededBy(plan), [plan]);
  const summary = useMemo(() => planSummary(plan), [plan]);

  const [hovered, setHovered] = useState<number | null>(null);
  const [flashed, setFlashed] = useState<number | null>(null);
  const [folded, setFolded] = useState(plan.fetches.length > 6);
  const cards = useRef(new Map<number, HTMLElement>());

  const related = useMemo(() => {
    if (hovered == null) return new Set<number>();
    const fetch = plan.fetches.find(f => f.id === hovered);
    return new Set([hovered, ...(fetch?.after ?? []), ...(dependents.get(hovered) ?? [])]);
  }, [hovered, plan, dependents]);

  const jump = (id: number) => {
    cards.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlashed(id);
    setTimeout(() => setFlashed(f => (f === id ? null : f)), 1200);
  };

  const links: Links = { hovered, related, flashed, setHovered, jump, folded };

  const byWave = new Map<number, FetchPlanFetch[]>();
  for (const f of plan.fetches) {
    const w = waves.get(f.id) ?? 1;
    byWave.set(w, [...(byWave.get(w) ?? []), f]);
  }

  return (
    <div className="size-full overflow-auto">
      <div className="grid gap-4 p-4 pt-16">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card px-4 py-2 text-xs">
          <span>
            <b>{summary.fetches}</b> fetches
          </span>
          <span>
            <b>{summary.waves}</b> {summary.waves === 1 ? 'wave' : 'waves'}
          </span>
          <span>
            <b>{summary.subgraphs}</b> subgraphs
          </span>
          {summary.defers > 0 && (
            <span>
              <b>{summary.defers}</b> deferred {summary.defers === 1 ? 'part' : 'parts'}
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-6 text-xs"
            onClick={() => setFolded(f => !f)}
          >
            {folded ? 'Unfold all' : 'Fold all'}
          </Button>
        </div>

        {plan.variables.length > 0 && (
          <section className="grid gap-2 rounded-lg border bg-card p-4">
            <h3 className="font-mono text-sm font-medium">Variables</h3>
            <div className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-xs">
              {plan.variables.map(v => (
                <Detail key={v.name} label={`$${v.name}`}>
                  {v.type}
                  {v.default ? ` = ${v.default}` : ''}
                </Detail>
              ))}
            </div>
          </section>
        )}

        {[...byWave].map(([wave, fetches]) => (
          <div key={wave} className="grid gap-2">
            <h2 className="text-xs font-medium text-muted-foreground">
              Wave {wave}
              {fetches.length > 1 && ` · ${fetches.length} fetches in parallel`}
            </h2>
            {fetches.map(fetch => (
              <Fetch
                key={fetch.id}
                fetch={fetch}
                defers={defers}
                plan={plan}
                dependents={dependents.get(fetch.id) ?? []}
                links={links}
                cardRef={el => {
                  if (el) cards.current.set(fetch.id, el);
                  else cards.current.delete(fetch.id);
                }}
              />
            ))}
          </div>
        ))}

        {defers.length > 0 && (
          <div className="grid gap-2">
            <h2 className="text-xs font-medium text-muted-foreground">Deferred parts</h2>
            {defers.map(defer => (
              <Defer key={defer.id} defer={defer} plan={plan} links={links} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
