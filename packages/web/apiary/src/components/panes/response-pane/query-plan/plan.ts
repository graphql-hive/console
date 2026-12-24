import { defaultQueryPlanLabels, type QueryPlanLabels } from './query-plan.labels';

/**
 * A query plan as a gateway sends it in `extensions.queryPlan`. It is read as it comes, with no
 * schema of its own: a kind this file does not know is drawn as a frame around whatever it holds.
 */
export type PlanNode = { kind: string; [key: string]: unknown };

/** One fetch as the diagram draws it: a card, with what its detail panel shows. */
export type PlanFetch = {
  /** Its place in the plan, such as `0.2.1`. Unique, and stable for one plan. */
  id: string;
  service: string;
  batch: boolean;
  /** Where the result lands, one per entity batch. Empty for a root fetch. */
  paths: string[];
  requires?: string;
  variables: string[];
  operationKind?: string;
  operation: string;
};

/** What the diagram draws: fetches, arrows between the items of a sequence, and frames. */
export type PlanItem =
  | { type: 'fetch'; fetch: PlanFetch }
  | { type: 'sequence'; items: PlanItem[] }
  | { type: 'parallel'; items: PlanItem[] }
  | { type: 'frame'; label: string; detail?: string; sections: PlanSection[] };

export type PlanSection = { label?: string; detail?: string; item?: PlanItem };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNode = (value: unknown): value is PlanNode =>
  isRecord(value) && typeof value.kind === 'string';

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

/** A Flatten path as text: fields joined by dots, `@` for each item of a list. */
export const pathText = (path: unknown): string => {
  if (!Array.isArray(path)) return '';
  let out = '';
  for (const segment of path) {
    if (isRecord(segment) && Array.isArray(segment.TypeCondition)) {
      out += `|[${segment.TypeCondition.join(',')}]`;
      continue;
    }
    const part = segment === '@' ? '@' : isRecord(segment) ? text(segment.Field) : text(segment);
    if (part === undefined) continue;
    out += out === '' ? part : `.${part}`;
  }
  return out;
};

const selectionText = (selections: unknown): string => {
  if (!Array.isArray(selections)) return '';
  return selections
    .map(selection => {
      if (!isRecord(selection)) return '';
      if (selection.kind === 'InlineFragment') {
        const on = text(selection.typeCondition);
        return `...${on ? ` on ${on}` : ''} { ${selectionText(selection.selections)} }`;
      }
      if (selection.kind === 'FragmentSpread') return `...${text(selection.name) ?? ''}`;
      const inner = selectionText(selection.selections);
      return inner ? `${text(selection.name) ?? ''} { ${inner} }` : (text(selection.name) ?? '');
    })
    .filter(Boolean)
    .join(' ');
};

const fetchOf = (
  node: PlanNode,
  id: string,
  path: string | undefined,
  labels: QueryPlanLabels,
): PlanFetch => {
  const batch = node.kind === 'BatchFetch';
  const aliases =
    batch && isRecord(node.entityBatch) && Array.isArray(node.entityBatch.aliases)
      ? node.entityBatch.aliases.filter(isRecord)
      : [];
  const batchPaths = aliases.flatMap(alias =>
    Array.isArray(alias.paths) ? alias.paths.map(pathText) : [],
  );
  const requires = batch ? aliases[0]?.requires : node.requires;

  return {
    id,
    service: text(node.serviceName) ?? labels.unknownSubgraph,
    batch,
    paths: batch ? batchPaths : path ? [path] : [],
    requires: selectionText(requires) || undefined,
    variables: Array.isArray(node.variableUsages)
      ? node.variableUsages.filter((name): name is string => typeof name === 'string')
      : [],
    operationKind: text(node.operationKind),
    operation: text(node.operation) ?? '',
  };
};

const section = (
  label: string | undefined,
  node: unknown,
  id: string,
  labels: QueryPlanLabels,
  detail?: string,
): PlanSection => ({
  label,
  detail,
  item: isNode(node) ? itemOf(node, id, undefined, labels) : undefined,
});

const itemOf = (
  node: PlanNode,
  id: string,
  path: string | undefined,
  labels: QueryPlanLabels,
): PlanItem => {
  const children = (nodes: unknown) =>
    (Array.isArray(nodes) ? nodes.filter(isNode) : []).map((child, index) =>
      itemOf(child, `${id}.${index}`, undefined, labels),
    );

  switch (node.kind) {
    case 'Fetch':
    case 'BatchFetch':
      return { type: 'fetch', fetch: fetchOf(node, id, path, labels) };
    case 'Flatten':
      return isNode(node.node)
        ? itemOf(node.node, id, pathText(node.path), labels)
        : { type: 'sequence', items: [] };
    case 'Sequence':
      return { type: 'sequence', items: children(node.nodes) };
    case 'Parallel':
      return { type: 'parallel', items: children(node.nodes) };
    case 'Condition':
      return {
        type: 'frame',
        label: labels.condition,
        detail: text(node.condition) ? `$${text(node.condition)}` : undefined,
        sections: [
          ...(isNode(node.ifClause)
            ? [section(labels.ifBranch, node.ifClause, `${id}.if`, labels)]
            : []),
          ...(isNode(node.elseClause)
            ? [section(labels.elseBranch, node.elseClause, `${id}.else`, labels)]
            : []),
        ],
      };
    case 'Subscription':
      return {
        type: 'frame',
        label: labels.subscription,
        sections: [section(undefined, node.primary, `${id}.primary`, labels)],
      };
    case 'Defer': {
      const primary = isRecord(node.primary) ? node.primary.node : undefined;
      const deferred = Array.isArray(node.deferred) ? node.deferred.filter(isRecord) : [];
      return {
        type: 'frame',
        label: labels.defer,
        sections: [
          section(labels.primary, primary, `${id}.primary`, labels),
          ...deferred.map((entry, index) =>
            section(
              labels.deferred,
              entry.node,
              `${id}.deferred${index}`,
              labels,
              text(entry.label),
            ),
          ),
        ],
      };
    }
    default:
      return {
        type: 'frame',
        label: node.kind,
        sections: [
          ...(isNode(node.node) ? [section(undefined, node.node, `${id}.node`, labels)] : []),
          ...children(node.nodes).map(item => ({ item })),
        ],
      };
  }
};

/** The plan in a result's `extensions`, when the gateway sent one. */
export const planOf = (result: unknown): PlanNode | undefined => {
  const extensions = isRecord(result) ? result.extensions : undefined;
  const plan = isRecord(extensions) ? extensions.queryPlan : undefined;
  return isNode(plan) ? plan : undefined;
};

/** What to draw for a plan. Undefined for a plan with nothing to fetch. */
export const planItem = (
  plan: PlanNode,
  labels: QueryPlanLabels = defaultQueryPlanLabels,
): PlanItem | undefined => {
  const root = plan.kind === 'QueryPlan' ? plan.node : plan;
  return isNode(root) ? itemOf(root, '0', undefined, labels) : undefined;
};

export const planFetches = (item: PlanItem | undefined): PlanFetch[] => {
  if (!item) return [];
  if (item.type === 'fetch') return [item.fetch];
  if (item.type === 'frame') return item.sections.flatMap(entry => planFetches(entry.item));
  return item.items.flatMap(planFetches);
};

export const holdsFetch = (item: PlanItem | undefined, id: string | undefined): boolean =>
  id !== undefined && planFetches(item).some(fetch => fetch.id === id);

/** Whether a fetch answers a search: by subgraph, by where it lands, or by a type it names. */
export const fetchMatches = (fetch: PlanFetch, term: string) => {
  const wanted = term.trim().toLowerCase();
  if (wanted === '') return false;
  return [fetch.service, ...fetch.paths, fetch.requires ?? ''].some(part =>
    part.toLowerCase().includes(wanted),
  );
};
