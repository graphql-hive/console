import { graphql } from '../__generated__';
import type {
  AddMetricAlertRuleInput,
  AlertFormOptionsQuery,
  AlertHistoryQuery,
  AlertMetricQuery,
  AlertRuleQuery,
  AlertRulesQuery,
  OperationStatsFilterInput,
} from '../__generated__/graphql';
import type { AlertChannel } from '../../components/blocks/metric-alerts/alert-sends-to';
import type {
  AlertState,
  AlertStateSegment,
} from '../../components/data/alert-state-bar/alert-state-bar';
import type { TimeSeriesSeriesProps } from '../../components/data/time-series/time-series';
import type { AlertFormValues } from '../../components/forms/alert-form/alert-form';
import { alertFormFilters, type AlertFormChannelKind } from '../alert-form';
import { valueTicks } from '../charts';
import {
  alertAmount,
  alertBy,
  alertChannelKindNames,
  alertChartLabel,
  alertFacts,
  alertFires,
  alertFiresWhen,
  alertHappened,
  alertInsightsLink,
  alertLasted,
  alertLastFired,
  alertMetricMeta,
  alertMetricTitle,
  alertMinutes,
  alertMore,
  alertNeverFired,
  alertPageText,
  alertReading,
  alertSendsNothing,
  alertSeverityNames,
  alertThreshold,
  alertTracesLink,
  alertTypeNames,
  alertWhen,
  metricAlertsText,
  type AlertChange,
  type AlertCondition,
  type AlertIncident,
  type AlertRule,
} from '../metric-alert-pages';
import { dateOf, timeAgo, timeOf } from './format';

/** A target's alert rules, each with its state now and its changes over a period. */
export const AlertRulesDocument = graphql(`
  query AlertRules($target: TargetReferenceInput!, $from: DateTime!, $to: DateTime!) {
    target(reference: $target) {
      id
      metricAlertRulesLimit
      project {
        id
        viewerCanModifyAlerts
      }
      metricAlertRules {
        id
        name
        type
        metric
        thresholdType
        thresholdValue
        direction
        severity
        timeWindowMinutes
        enabled
        state
        lastTriggeredAt
        incidentCount
        channels {
          id
          type
        }
        stateAt(timestamp: $from)
        stateLog(from: $from, to: $to) {
          id
          createdAt
          toState
        }
      }
    }
  }
`);

/** Every state change of a target's rules in a period, newest first. */
export const AlertHistoryDocument = graphql(`
  query AlertHistory($target: TargetReferenceInput!, $from: DateTime!, $to: DateTime!) {
    target(reference: $target) {
      id
      metricAlertRulesLimit
      project {
        id
        viewerCanModifyAlerts
      }
      metricAlertRules {
        id
        enabled
        state
      }
      metricAlertRuleStateLog(from: $from, to: $to) {
        id
        createdAt
        fromState
        toState
        value
        previousValue
        thresholdValue
        rule {
          id
          name
          type
          metric
          thresholdType
          thresholdValue
          direction
          severity
          timeWindowMinutes
        }
      }
    }
  }
`);

/** One rule with its states over a period and its incidents. */
export const AlertRuleDocument = graphql(`
  query AlertRule($target: TargetReferenceInput!, $id: ID!, $from: DateTime!, $to: DateTime!) {
    target(reference: $target) {
      id
      project {
        id
        viewerCanModifyAlerts
      }
      metricAlertRule(id: $id) {
        id
        name
        type
        metric
        thresholdType
        thresholdValue
        direction
        severity
        timeWindowMinutes
        confirmationMinutes
        enabled
        state
        lastTriggeredAt
        createdAt
        createdBy {
          id
          displayName
        }
        updatedAt
        updatedBy {
          id
          displayName
        }
        channels {
          id
          name
          type
          disabledAt
        }
        savedFilter {
          id
          name
          filters {
            operationHashes
            excludeOperations
            schemaCoordinates
            excludeClientFilters
            clientFilters {
              name
              versions
            }
          }
        }
        stateAt(timestamp: $from)
        stateLog(from: $from, to: $to) {
          id
          createdAt
          toState
        }
        incidents(first: 20) {
          edges {
            node {
              id
              startedAt
              resolvedAt
              currentValue
              previousValue
              thresholdValue
              stateLog {
                id
                createdAt
                toState
              }
            }
          }
        }
      }
    }
  }
`);

/** The numbers a rule watches over a period, asked apart because retention may refuse a long one. */
export const AlertMetricDocument = graphql(`
  query AlertMetric(
    $target: TargetReferenceInput!
    $period: DateRangeInput!
    $filter: OperationStatsFilterInput
    $resolution: Int!
  ) {
    target(reference: $target) {
      id
      operationsStats(period: $period, filter: $filter) {
        requestsOverTime(resolution: $resolution) {
          date
          value
        }
        failuresOverTime(resolution: $resolution) {
          date
          value
        }
        durationOverTime(resolution: $resolution) {
          date
          duration {
            avg
            p75
            p90
            p95
            p99
          }
        }
      }
    }
  }
`);

/** What the alert form offers: the project's channels and the target's shared saved filters. */
export const AlertFormOptionsDocument = graphql(`
  query AlertFormOptions($target: TargetReferenceInput!) {
    target(reference: $target) {
      id
      project {
        id
        alertChannels {
          id
          name
          type
          disabledAt
        }
      }
      savedFilters(first: 50, visibility: SHARED) {
        edges {
          node {
            id
            name
          }
        }
      }
    }
  }
`);

export const AddMetricAlertRuleDocument = graphql(`
  mutation AddMetricAlertRule($input: AddMetricAlertRuleInput!) {
    addMetricAlertRule(input: $input) {
      ok {
        addedMetricAlertRule {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const UpdateMetricAlertRuleDocument = graphql(`
  mutation UpdateMetricAlertRule($input: UpdateMetricAlertRuleInput!) {
    updateMetricAlertRule(input: $input) {
      ok {
        updatedMetricAlertRule {
          id
        }
      }
      error {
        message
      }
    }
  }
`);

export const DeleteMetricAlertRulesDocument = graphql(`
  mutation DeleteMetricAlertRules($input: DeleteMetricAlertRulesInput!) {
    deleteMetricAlertRules(input: $input) {
      ok {
        deletedMetricAlertRuleIds
      }
      error {
        message
      }
    }
  }
`);

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

type AlertPeriod = { from: string; to: string };

const rangeLengths: Record<string, number> = {
  '1h': hour,
  '6h': 6 * hour,
  '24h': day,
  '7d': 7 * day,
  '30d': 30 * day,
};

/** One of the alert page's ranges as a period that ends now. */
export const alertPeriod = (range: string, now: Date): AlertPeriod => ({
  from: new Date(now.getTime() - (rangeLengths[range] ?? 7 * day)).toISOString(),
  to: now.toISOString(),
});

type Listed = NonNullable<AlertRulesQuery['target']>['metricAlertRules'][number];
type Opened = NonNullable<NonNullable<AlertRuleQuery['target']>['metricAlertRule']>;
type Ruled = Pick<
  Listed,
  'type' | 'metric' | 'thresholdType' | 'thresholdValue' | 'direction' | 'timeWindowMinutes'
>;

const conditionOf = (rule: Ruled, threshold = rule.thresholdValue): AlertCondition => ({
  type: rule.type,
  metric: rule.metric,
  change: rule.thresholdType === 'PERCENTAGE_CHANGE',
  direction: rule.direction,
  value: threshold,
  windowMinutes: rule.timeWindowMinutes,
});

const stateNames = {
  NORMAL: 'normal',
  PENDING: 'pending',
  FIRING: 'firing',
  RECOVERING: 'recovering',
} as const;

/** A rule's state as the screens name it. A rule that is off is paused. */
export const alertStateOf = (rule: Pick<Listed, 'enabled' | 'state'>): AlertState =>
  rule.enabled ? stateNames[rule.state] : 'paused';

// What a rule read: the number itself, or for a change how far it moved from the window before.
const readingOf = (condition: AlertCondition, value: number, previous?: number | null) =>
  condition.change ? (previous ? ((value - previous) / previous) * 100 : 0) : value;

const whenOf = (moment: string) => alertWhen(dateOf(moment), timeOf(moment));

type Logged = { createdAt: string; toState: keyof typeof stateNames };

// The state log comes newest first. The bar reads oldest first, from the state the period began in.
const segmentsOf = (
  rule: Pick<Listed, 'enabled' | 'stateAt'> & { stateLog: readonly Logged[] },
  period: AlertPeriod,
): AlertStateSegment[] => {
  if (!rule.enabled) {
    return [{ state: 'paused', share: 1 }];
  }
  const from = new Date(period.from).getTime();
  const to = new Date(period.to).getTime();
  const changes = [...rule.stateLog].reverse();
  const moments = [from, ...changes.map(change => new Date(change.createdAt).getTime()), to];
  const states = [rule.stateAt, ...changes.map(change => change.toState)];
  return states
    .map((state, index) => ({
      state: stateNames[state],
      share: Math.max(0, moments[index + 1]! - moments[index]!),
    }))
    .filter(segment => segment.share > 0);
};

const sinceOf = (
  rule: Pick<Listed, 'enabled' | 'state'> & { stateLog: readonly Logged[] },
  now: Date,
) => {
  const last = rule.stateLog[0];
  return rule.enabled && rule.state !== 'NORMAL' && last
    ? alertMinutes((now.getTime() - new Date(last.createdAt).getTime()) / minute)
    : undefined;
};

/** The rows of Alert rules. */
export const toAlertRules = (data: AlertRulesQuery | undefined, now: Date): AlertRule[] => {
  const period = { from: new Date(now.getTime() - 7 * day).toISOString(), to: now.toISOString() };
  return (data?.target?.metricAlertRules ?? []).map(rule => {
    const kinds = [...new Set(rule.channels.map(channel => alertChannelKindNames[channel.type]!))];
    return {
      id: rule.id,
      name: rule.name,
      state: alertStateOf(rule),
      since: sinceOf(rule, now),
      firesWhen: alertFiresWhen(conditionOf(rule)),
      severity: alertSeverityNames[rule.severity],
      week: segmentsOf(rule, period),
      lastFired: rule.lastTriggeredAt ? timeAgo(rule.lastTriggeredAt, now) : alertNeverFired,
      sendsTo: kinds.length > 0 ? kinds.join(', ') : alertSendsNothing,
      incidents: rule.incidentCount,
    };
  });
};

/** The rows of Alert history, newest first. A change whose rule is gone is left out. */
export const toAlertChanges = (data: AlertHistoryQuery | undefined): AlertChange[] =>
  (data?.target?.metricAlertRuleStateLog ?? []).flatMap(change => {
    const { rule } = change;
    if (!rule) {
      return [];
    }
    const condition = conditionOf(rule, change.thresholdValue ?? rule.thresholdValue);
    return [
      {
        id: change.id,
        when: whenOf(change.createdAt),
        alert: rule.id,
        name: rule.name,
        state: stateNames[change.toState],
        was: stateNames[change.fromState],
        type: alertTypeNames[rule.type],
        severity: alertSeverityNames[rule.severity],
        value:
          change.value == null
            ? ''
            : alertReading(condition, readingOf(condition, change.value, change.previousValue)),
        threshold: alertThreshold(condition),
      },
    ];
  });

/** How often alerts started firing in the period, and how many are firing now. */
export const toAlertHistoryCounts = (data: AlertHistoryQuery | undefined) => ({
  rules: data?.target?.metricAlertRules.length ?? 0,
  fired: (data?.target?.metricAlertRuleStateLog ?? []).filter(
    change => change.toState === 'FIRING' && change.fromState === 'PENDING',
  ).length,
  firing: (data?.target?.metricAlertRules ?? []).filter(
    rule => rule.enabled && rule.state === 'FIRING',
  ).length,
});

const bars = 28;
const severities = [
  { key: 'CRITICAL', color: 'danger' },
  { key: 'WARNING', color: 'warning' },
  { key: 'INFO', color: 'info' },
] as const;

const xTicks = (from: number, to: number, count = 7) => {
  const short = to - from <= 2 * day;
  return Array.from({ length: count }, (_, index) => {
    const moment = new Date(from + ((to - from) * index) / count).toISOString();
    return { at: index / count, label: short ? timeOf(moment) : dateOf(moment) };
  });
};

const pointOf = (from: number, step: number) => (index: number) => {
  const moment = new Date(from + index * step).toISOString();
  return `${dateOf(moment)}, ${timeOf(moment)}`;
};

/** The Alerts fired chart: how often alerts started firing in each bar of the period, by severity. */
export function toAlertFiringsChart(
  data: AlertHistoryQuery | undefined,
  period: AlertPeriod,
): { chart: TimeSeriesSeriesProps; hoursPerBar: number } {
  const from = new Date(period.from).getTime();
  const to = new Date(period.to).getTime();
  const step = (to - from) / bars;
  const fired = (data?.target?.metricAlertRuleStateLog ?? []).filter(
    change => change.toState === 'FIRING' && change.fromState === 'PENDING' && change.rule,
  );
  const series = severities.map(({ key, color }) => {
    const values = Array.from({ length: bars }, () => 0);
    for (const change of fired) {
      if (change.rule!.severity === key) {
        const bar = Math.floor((new Date(change.createdAt).getTime() - from) / step);
        values[Math.min(bars - 1, Math.max(0, bar))]! += 1;
      }
    }
    return { label: alertSeverityNames[key], color, values };
  });
  const most = Math.max(
    ...Array.from({ length: bars }, (_, bar) =>
      series.reduce((sum, entry) => sum + entry.values[bar]!, 0),
    ),
  );
  const yMax = Math.max(4, Math.ceil(most / 4) * 4);
  return {
    hoursPerBar: step / hour,
    chart: {
      label: alertChartLabel(
        metricAlertsText.history.chart,
        dateOf(period.from),
        dateOf(period.to),
      ),
      kind: 'bars',
      stacked: true,
      series,
      yMax,
      yTicks: valueTicks(yMax, yMax / 4, String),
      xTicks: xTicks(from, to),
      formatPoint: pointOf(from, step),
      formatValue: String,
    },
  };
}

const incidentOf = (
  rule: Opened,
  incident: Opened['incidents']['edges'][number]['node'],
  now: Date,
): AlertIncident => {
  const condition = conditionOf(rule, incident.thresholdValue);
  const started = new Date(incident.startedAt).getTime();
  const ongoing = incident.resolvedAt == null;
  const ended = ongoing ? now.getTime() : new Date(incident.resolvedAt!).getTime();
  const log = incident.stateLog.filter(change => change.toState !== 'NORMAL');
  const parts =
    log.length > 0
      ? log.map((change, index) => ({
          state: stateNames[change.toState],
          minutes:
            ((index + 1 < log.length ? new Date(log[index + 1]!.createdAt).getTime() : ended) -
              new Date(change.createdAt).getTime()) /
            minute,
        }))
      : [{ state: 'firing' as const, minutes: (ended - started) / minute }];
  return {
    id: incident.id,
    started: whenOf(incident.startedAt),
    lasted: alertLasted((ended - started) / minute, ongoing),
    happened: alertHappened(parts, ongoing),
    firedAt: alertReading(
      condition,
      readingOf(condition, incident.currentValue, incident.previousValue),
    ),
    threshold: alertThreshold(condition),
  };
};

/** One rule as its page reads it. */
export function toAlertPage(rule: Opened, period: AlertPeriod, now: Date) {
  const condition = conditionOf(rule);
  const filter = rule.savedFilter?.name;
  const severity = alertSeverityNames[rule.severity];
  return {
    id: rule.id,
    name: rule.name,
    state: alertStateOf(rule),
    since: sinceOf(rule, now),
    severity,
    fires: alertFires(condition, filter),
    lastFired: alertLastFired(
      rule.lastTriggeredAt ? timeAgo(rule.lastTriggeredAt, now) : undefined,
    ),
    metric: { title: alertMetricTitle(condition), meta: alertMetricMeta(filter) },
    facts: alertFacts(condition, severity, rule.confirmationMinutes, filter),
    by: alertBy(rule.createdBy?.displayName, dateOf(rule.createdAt)),
    changed: alertBy(rule.updatedBy?.displayName, dateOf(rule.updatedAt)),
    segments: segmentsOf(rule, period),
    incidents: rule.incidents.edges.map(edge => incidentOf(rule, edge.node, now)),
    channels: rule.channels.map(toChannel),
    more: alertMore(filter),
    links: { insights: alertInsightsLink(condition, filter), traces: alertTracesLink(condition) },
    filter: rule.savedFilter?.id,
  };
}

type Channel = { id: string; name: string; type: string; disabledAt?: string | null };

const toChannel = (channel: Channel): AlertChannel => ({
  id: channel.id,
  name: channel.name,
  kind: alertChannelKindNames[channel.type] ?? channel.type,
});

/** The rule's saved filter as the stats take a filter, so the chart reads what the rule reads. */
export const alertStatsFilter = (
  rule: Opened | undefined,
): OperationStatsFilterInput | undefined => {
  const filters = rule?.savedFilter?.filters;
  if (!filters) {
    return undefined;
  }
  return {
    operationIds: filters.operationHashes.length > 0 ? filters.operationHashes : undefined,
    excludeOperations: filters.excludeOperations ?? undefined,
    schemaCoordinates: filters.schemaCoordinates.length > 0 ? filters.schemaCoordinates : undefined,
    clientVersionFilters:
      filters.clientFilters.length > 0
        ? filters.clientFilters.map(client => ({
            clientName: client.name,
            versions: client.versions,
          }))
        : undefined,
    excludeClientVersionFilters: filters.excludeClientFilters ?? undefined,
  };
};

export const alertResolution = 56;

// The smallest round ceiling over `max` that splits into four even steps.
const ceiling = (max: number) => {
  const rough = Math.max(max, 1e-9) / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map(times => times * power).find(size => size >= rough)!;
  return { yMax: step * 4, step };
};

const metricKeys = { AVG: 'avg', P75: 'p75', P90: 'p90', P95: 'p95', P99: 'p99' } as const;

/** The chart on a rule's page: the number it watches over the period, with its threshold as a line. */
export function toAlertChart(
  rule: Opened,
  data: AlertMetricQuery | undefined,
  period: AlertPeriod,
): TimeSeriesSeriesProps | undefined {
  const stats = data?.target?.operationsStats;
  if (!stats) {
    return undefined;
  }
  const condition = conditionOf(rule);
  const from = new Date(period.from).getTime();
  const to = new Date(period.to).getTime();
  const title = alertMetricTitle(condition);
  const failures = new Map(stats.failuresOverTime.map(point => [point.date, point.value]));
  const values =
    rule.type === 'LATENCY'
      ? stats.durationOverTime.map(point => point.duration[metricKeys[rule.metric ?? 'P95']])
      : rule.type === 'ERROR_RATE'
        ? stats.requestsOverTime.map(point =>
            point.value > 0 ? ((failures.get(point.date) ?? 0) / point.value) * 100 : 0,
          )
        : stats.requestsOverTime.map(point => point.value);
  // A count of requests depends on how long a point is, so only a rate or a time gets the line.
  const lined = !condition.change && rule.type !== 'TRAFFIC';
  const { yMax, step } = ceiling(Math.max(0, ...values, lined ? rule.thresholdValue : 0));
  const format = (value: number) => alertAmount({ type: rule.type, change: false }, value);
  return {
    label: alertChartLabel(title, dateOf(period.from), dateOf(period.to)),
    kind: 'line',
    series: [{ label: title, color: 'accent', values }],
    yMax,
    yTicks: Array.from({ length: 5 }, (_, index) => ({
      at: index / 4,
      label: format(index * step),
    })),
    xTicks: xTicks(from, to),
    formatPoint: pointOf(from, (to - from) / Math.max(1, values.length)),
    formatValue: format,
    threshold: lined
      ? {
          value: rule.thresholdValue,
          label: alertPageText.threshold(format(rule.thresholdValue)),
          labelIn: 'legend',
        }
      : undefined,
  };
}

const channelKinds: Record<string, AlertFormChannelKind> = {
  SLACK: 'slack',
  WEBHOOK: 'webhook',
  DISCORD: 'discord',
  MSTEAMS_WEBHOOK: 'teams',
};

export type AlertFormOptions = {
  channels: AlertChannel[];
  channelKinds: Record<string, AlertFormChannelKind>;
  /** All operations, then the shared saved filters by their ids. */
  filters: { value: string; label: string }[];
};

/** What the alert form offers on this target. */
export function toAlertFormOptions(data: AlertFormOptionsQuery | undefined): AlertFormOptions {
  const channels = data?.target?.project.alertChannels ?? [];
  return {
    channels: channels.map(toChannel),
    channelKinds: Object.fromEntries(
      channels.map(channel => [channel.id, channelKinds[channel.type] ?? 'webhook']),
    ),
    filters: [
      alertFormFilters[0]!,
      ...(data?.target?.savedFilters.edges ?? []).map(edge => ({
        value: edge.node.id,
        label: edge.node.name,
      })),
    ],
  };
}

/** A rule as the form holds it, to edit. */
export const toAlertFormValues = (rule: Opened): AlertFormValues => {
  const change = rule.thresholdType === 'PERCENTAGE_CHANGE';
  return {
    metric:
      rule.type === 'TRAFFIC'
        ? 'requests'
        : rule.type === 'ERROR_RATE'
          ? 'error-rate'
          : metricKeys[rule.metric ?? 'P95'],
    on: rule.savedFilter?.id ?? 'all',
    direction: change
      ? rule.direction === 'ABOVE'
        ? 'rises'
        : 'falls'
      : rule.direction === 'ABOVE'
        ? 'above'
        : 'below',
    value: String(Math.abs(rule.thresholdValue)),
    window: String(rule.timeWindowMinutes),
    hold: `${rule.confirmationMinutes} min`,
    channels: rule.channels.map(channel => channel.id),
    name: rule.name,
    severity: rule.severity.toLowerCase() as AlertFormValues['severity'],
  };
};

// "90", "90 min" and "1 hr 30 min" are all ninety minutes.
const heldMinutes = (text: string): number => {
  const hours = /(\d+)\s*h/i.exec(text);
  const minutes = /(\d+)\s*(?:m|$)/i.exec(text);
  return Number(hours?.[1] ?? 0) * 60 + Number(minutes?.[1] ?? 0);
};

/** The form as the API takes a rule. A fall is a change below a negative threshold. */
export const toAlertInput = (values: AlertFormValues): Omit<AddMetricAlertRuleInput, 'target'> => {
  const change = values.direction === 'rises' || values.direction === 'falls';
  const below = values.direction === 'below' || values.direction === 'falls';
  const latency = values.metric.startsWith('p') || values.metric === 'avg';
  const number = Number(values.value) || 0;
  return {
    name: values.name.trim(),
    type: latency ? 'LATENCY' : values.metric === 'error-rate' ? 'ERROR_RATE' : 'TRAFFIC',
    metric: latency
      ? (values.metric.toUpperCase() as NonNullable<AddMetricAlertRuleInput['metric']>)
      : undefined,
    thresholdType: change ? 'PERCENTAGE_CHANGE' : 'FIXED_VALUE',
    thresholdValue: values.direction === 'falls' ? -number : number,
    direction: below ? 'BELOW' : 'ABOVE',
    timeWindowMinutes: Number(values.window),
    confirmationMinutes: heldMinutes(values.hold),
    severity: values.severity.toUpperCase() as AddMetricAlertRuleInput['severity'],
    channelIds: [...values.channels],
    savedFilterId: values.on === 'all' ? undefined : values.on,
  };
};
