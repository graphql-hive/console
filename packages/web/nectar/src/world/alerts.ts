import { touches } from './history';
import { idOf } from './ids';
import { ago } from './time';
import { operationHash, trafficOf, type Atom, type Durations } from './traffic';
import type { AlertRule, Channel, Plan, SavedFilter } from './types';
import type { ProjectNode, TargetNode } from './world';

const minute = 60_000;
const day = 24 * 60 * minute;

/** The most rules a target may have, on every plan (`commerce/constants.ts` in the API). */
export const rulesLimit = 10;

/** How many days of state changes each plan keeps (`ALERT_STATE_LOG_RETENTION_DAYS` in the API). */
export const stateLogDays: Record<Plan, number> = { HOBBY: 7, PRO: 7, ENTERPRISE: 30 };

// Rules are run over this much of the past, which is as far back as their incidents go.
const evaluatedDays = 14;

const typeNames = {
  SLACK: 'AlertSlackChannel',
  WEBHOOK: 'AlertWebhookChannel',
  MSTEAMS_WEBHOOK: 'TeamsWebhookChannel',
  DISCORD: 'DiscordWebhookChannel',
} as const;

export type ChannelNode = {
  __typename: (typeof typeNames)[Channel['type']];
  id: string;
  project: ProjectNode;
  data: Channel;
};

export type FilterNode = { id: string; project: ProjectNode; data: SavedFilter; views: number };

export type RuleNode = {
  id: string;
  target: TargetNode;
  data: AlertRule;
  channels: ChannelNode[];
  filter?: FilterNode;
};

export const channelNode = (project: ProjectNode, data: Channel, key: string): ChannelNode => ({
  __typename: typeNames[data.type],
  id: idOf('channel', project.id, key),
  project,
  data,
});

type Held = { channels: ChannelNode[]; filters: FilterNode[] };

const projects = new WeakMap<ProjectNode, Held>();

/** A project's channels and saved filters, as lists a mutation can change. */
export function notifyingOf(project: ProjectNode): Held {
  let held = projects.get(project);
  if (!held) {
    held = {
      channels: (project.data.channels ?? []).map(data => channelNode(project, data, data.name)),
      filters: (project.data.filters ?? []).map(data => ({
        id: idOf('filter', project.id, data.name),
        project,
        data,
        views: data.views ?? 0,
      })),
    };
    projects.set(project, held);
  }
  return held;
}

/** One channel told when one target's schema changes. */
export type AlertNode = { id: string; channel: ChannelNode; target: TargetNode };

const notified = new WeakMap<ProjectNode, AlertNode[]>();

/** A project's schema notifications, as a list a mutation can change. */
export function schemaAlertsOf(
  project: ProjectNode,
  inProject: readonly TargetNode[],
): AlertNode[] {
  let alerts = notified.get(project);
  if (!alerts) {
    const { channels } = notifyingOf(project);
    alerts = inProject.flatMap(target =>
      (target.data.notify ?? []).flatMap(name => {
        const channel = channels.find(one => one.data.name === name);
        return channel ? [{ id: idOf('alert', target.id, name), channel, target }] : [];
      }),
    );
    notified.set(project, alerts);
  }
  return alerts;
}

const targets = new WeakMap<TargetNode, RuleNode[]>();

/** A target's alert rules, newest first, as a list a mutation can change. */
export function rulesOf(target: TargetNode): RuleNode[] {
  let rules = targets.get(target);
  if (!rules) {
    const { channels, filters } = notifyingOf(target.project);
    rules = (target.data.alerts ?? []).map(data => ({
      id: idOf('rule', target.id, data.name),
      target,
      data,
      channels: channels.filter(channel => data.channels.includes(channel.data.name)),
      filter: filters.find(filter => filter.data.name === data.filter),
    }));
    targets.set(target, rules);
  }
  return rules;
}

/** The rules of every target in a filter's project that are scoped by it. */
export const rulesUsing = (filter: FilterNode, inProject: readonly TargetNode[]): RuleNode[] =>
  inProject.flatMap(target => rulesOf(target).filter(rule => rule.filter === filter));

/** The hashes of the operations a filter names. */
export const hashesOf = (filter: FilterNode): string[] =>
  (filter.project.data.operations ?? [])
    .filter(operation => filter.data.operations?.includes(operation.name))
    .map(operationHash);

/** The usage a saved filter leaves, as a test of one atom. */
export function pickOf(
  target: TargetNode,
  filter: FilterNode | undefined,
): (atom: Atom) => boolean {
  if (!filter) {
    return () => true;
  }
  const { operations, clients, coordinates, excludeOperations, excludeClients } = filter.data;
  const touched = (coordinates ?? []).map(coordinate => touches(target, coordinate));
  return atom => {
    if (operations?.length && operations.includes(atom.operation.name) === !!excludeOperations) {
      return false;
    }
    if (clients?.length) {
      const named = clients.some(
        client =>
          client.name === atom.client &&
          (!client.versions?.length || client.versions.includes(atom.version)),
      );
      if (named === !!excludeClients) {
        return false;
      }
    }
    return touched.length === 0 || touched.some(touch => touch(atom.operation));
  };
}

export type State = 'NORMAL' | 'PENDING' | 'FIRING' | 'RECOVERING';

export type StateChangeNode = {
  id: string;
  rule: RuleNode;
  at: number;
  from: State;
  to: State;
  value: number;
  /** The window before, for a rule that watches change. */
  previous: number | null;
  threshold: number;
};

export type IncidentNode = {
  id: string;
  rule: RuleNode;
  startedAt: number;
  resolvedAt?: number;
  value: number;
  previous: number | null;
  threshold: number;
  /** Oldest first, from the change that opened it. */
  log: StateChangeNode[];
};

export type Evaluation = {
  state: State;
  /** Oldest first. */
  changes: StateChangeNode[];
  incidents: IncidentNode[];
  lastEvaluatedAt?: number;
  lastTriggeredAt?: number;
};

// How often the API runs a rule, by the length of its window. Nectar's usage is hourly, so it
// never runs one more often than every five minutes.
const everyMinutes = (windowMinutes: number) =>
  windowMinutes <= 60 ? 5 : windowMinutes <= 360 ? 5 : windowMinutes <= 1440 ? 15 : 30;

const metrics = { AVG: 'avg', P75: 'p75', P90: 'p90', P95: 'p95', P99: 'p99' } as const;

// An edit puts a new object in `data`, so a rule is run again when it or its filter was edited.
type Ran = { now: number; data: AlertRule; filter?: SavedFilter; evaluation: Evaluation };

const evaluations = new WeakMap<RuleNode, Ran>();

/**
 * A rule's history: what the API's evaluator would have logged, running the rule over the target's
 * usage from when the rule was made, with the evaluator's own state machine.
 */
export function evaluate(rule: RuleNode, now: Date): Evaluation {
  const { data, target } = rule;
  const known = evaluations.get(rule);
  if (known?.now === now.getTime() && known.data === data && known.filter === rule.filter?.data) {
    return known.evaluation;
  }
  const evaluation: Evaluation = { state: 'NORMAL', changes: [], incidents: [] };
  if (data.enabled !== false) {
    const traffic = trafficOf(target, now);
    const pick = pickOf(target, rule.filter);
    const step = everyMinutes(data.windowMinutes) * minute;
    const window = data.windowMinutes * minute;
    const confirmation = (data.confirmationMinutes ?? 0) * minute;
    const end = now.getTime();
    const created = new Date(ago(now, data.created)).getTime();
    const start = Math.ceil(Math.max(end - evaluatedDays * day, created) / step) * step;
    // Response times are held by the hour, so every window inside the same hours reads the same.
    const hours = new Map<string, Durations>();
    const durations = (from: number, to: number) => {
      const span = `${Math.floor(from / 3_600_000)}|${Math.ceil(to / 3_600_000)}`;
      let found = hours.get(span);
      if (!found) {
        found = traffic.durations(pick, from, to);
        hours.set(span, found);
      }
      return found;
    };
    const valueOf = (from: number, to: number): number => {
      if (data.type === 'LATENCY') {
        return durations(from, to)[metrics[data.metric ?? 'P95']];
      }
      const total = traffic.requests(pick, from, to);
      return data.type === 'TRAFFIC'
        ? total
        : total > 0
          ? (traffic.failures(pick, from, to) / total) * 100
          : 0;
    };
    const breaches = (value: number, previous: number | null): boolean => {
      let compared = value;
      if (data.thresholdType === 'PERCENTAGE_CHANGE') {
        const before = previous ?? 0;
        if (before === 0 && value === 0) {
          return false;
        }
        compared = before === 0 ? Number.POSITIVE_INFINITY : ((value - before) / before) * 100;
      }
      return data.direction === 'BELOW' ? compared < data.threshold : compared > data.threshold;
    };

    let since = start;
    let open: IncidentNode | undefined;
    for (let at = start; at <= end; at += step) {
      const value = valueOf(at - window, at);
      const previous =
        data.thresholdType === 'PERCENTAGE_CHANGE' ? valueOf(at - 2 * window, at - window) : null;
      const move = (to: State) => {
        const change: StateChangeNode = {
          id: idOf('change', rule.id, String(at)),
          rule,
          at,
          from: evaluation.state,
          to,
          value,
          previous,
          threshold: data.threshold,
        };
        evaluation.changes.push(change);
        open?.log.push(change);
        evaluation.state = to;
        since = at;
      };
      const confirmed = confirmation === 0 || at - since >= confirmation;
      if (breaches(value, previous)) {
        if (evaluation.state === 'NORMAL') {
          move('PENDING');
        } else if (evaluation.state === 'PENDING' && confirmed) {
          open = {
            id: idOf('incident', rule.id, String(at)),
            rule,
            startedAt: at,
            value,
            previous,
            threshold: data.threshold,
            log: [],
          };
          evaluation.incidents.push(open);
          evaluation.lastTriggeredAt = at;
          move('FIRING');
        } else if (evaluation.state === 'RECOVERING') {
          move('FIRING');
        }
      } else if (evaluation.state === 'PENDING') {
        move('NORMAL');
      } else if (evaluation.state === 'FIRING') {
        move('RECOVERING');
      } else if (evaluation.state === 'RECOVERING' && confirmed) {
        if (open) {
          open.resolvedAt = at;
        }
        move('NORMAL');
        open = undefined;
      }
      evaluation.lastEvaluatedAt = at;
    }
  }
  evaluations.set(rule, { now: now.getTime(), data, filter: rule.filter?.data, evaluation });
  return evaluation;
}
