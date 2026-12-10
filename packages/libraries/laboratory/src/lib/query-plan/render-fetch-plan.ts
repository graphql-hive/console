import { parse, print } from 'graphql';
import type { FetchPlan, FetchPlanCall, FetchPlanDefer, FetchPlanFetch } from './schema';

function indent(depth: number): string {
  return '  '.repeat(depth);
}

/** `text` printed as GraphQL at `depth`, or as it is when it doesn't parse */
export function pretty(text: string, depth = 0): string {
  let printed = text;
  try {
    printed = print(parse(text));
  } catch {
    // shown as sent
  }
  return printed
    .split('\n')
    .map(line => `${indent(depth)}${line}`)
    .join('\n');
}

export function renderFetchPlan(plan: FetchPlan): string {
  const lines: string[] = ['FetchPlan {'];

  if (plan.variables.length) {
    lines.push(`${indent(1)}variables {`);
    for (const v of plan.variables) {
      lines.push(`${indent(2)}$${v.name}: ${v.type}${v.default ? ` = ${v.default}` : ''}`);
    }
    lines.push(`${indent(1)}}`);
  }

  if (!plan.fetches.length) {
    lines.push(`${indent(1)}None`);
  }

  for (const fetch of plan.fetches) {
    lines.push(renderFetch(fetch, 1));
  }

  for (const defer of plan.defers ?? []) {
    lines.push(renderDefer(defer, 1));
  }

  lines.push('}');
  return lines.join('\n');
}

export function renderFetch(fetch: FetchPlanFetch, depth = 0): string {
  const args = [`id: ${fetch.id}`, `service: "${fetch.subgraph}"`];
  if (fetch.after.length) args.push(`after: [${fetch.after.join(', ')}]`);
  if (fetch.defer != null) args.push(`defer: ${fetch.defer}`);

  const lines: string[] = [`${indent(depth)}${fetch.kind}(${args.join(', ')}) {`];
  if (fetch.merge) {
    lines.push(`${indent(depth + 1)}merge: ${fetch.merge}`);
  }
  if (fetch.calls?.length) {
    for (const call of fetch.calls) {
      lines.push(renderCall(call, depth + 1, fetch.calls.length > 1));
    }
  } else {
    lines.push(pretty(fetch.operation, depth + 1));
  }
  lines.push(`${indent(depth)}}`);
  return lines.join('\n');
}

function renderCall(call: FetchPlanCall, depth: number, wrap: boolean): string {
  const inner = wrap ? depth + 1 : depth;
  const lines: string[] = [];
  if (wrap) lines.push(`${indent(depth)}call {`);
  lines.push(`${indent(inner)}merge: ${call.merge.join(', ')}`);
  for (const c of call.context ?? []) {
    lines.push(`${indent(inner)}context: $${c.variable} = ${c.path} { ${c.selection} }`);
  }
  lines.push(pretty(call.representations, inner), `${indent(inner)}=>`);
  lines.push(pretty(call.selection, inner));
  if (wrap) lines.push(`${indent(depth)}}`);
  return lines.join('\n');
}

export function renderDefer(defer: FetchPlanDefer, depth = 0): string {
  const args = [`id: ${defer.id}`];
  if (defer.label) args.push(`label: ${JSON.stringify(defer.label)}`);
  if (defer.if) args.push(`if: $${defer.if}`);
  if (defer.parent != null) args.push(`parent: ${defer.parent}`);

  const lines: string[] = [`${indent(depth)}Defer(${args.join(', ')}) {`];
  lines.push(`${indent(depth + 1)}path: ${defer.path}`);
  lines.push(`${indent(depth + 1)}fetches: [${defer.fetches.join(', ')}]`);
  if (defer.selection) {
    lines.push(pretty(defer.selection, depth + 1));
  }
  lines.push(`${indent(depth)}}`);
  return lines.join('\n');
}
