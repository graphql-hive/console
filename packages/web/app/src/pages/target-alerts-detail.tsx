import { useMemo, useState } from 'react';
import { subMinutes } from 'date-fns';
import { useQuery } from 'urql';
import { BackLink } from '@/components/navigation/back-link';
import { AlertConditionsPanel } from '@/components/target/alerts/alert-conditions-panel';
import {
  AlertEventsTable,
  type AlertEventsTableRule,
} from '@/components/target/alerts/alert-events-table';
import { AlertMetricChart } from '@/components/target/alerts/alert-metric-chart';
import { ALERTS_POLL_INTERVAL_MS } from '@/components/target/alerts/alert-polling';
import { AlertStateTransitionsBar } from '@/components/target/alerts/alert-state-transitions-bar';
import { viewRangeOptions, viewRangeWithin } from '@/components/target/alerts/view-range-options';
import { NotFound, resourceAccessDescription } from '@/components/ui/not-found/not-found';
import { PageLead } from '@/components/ui/page-lead';
import { Select } from '@/components/ui/primitives/floating/select/select';
import { Spinner } from '@/components/ui/primitives/spinner/spinner';
import { graphql } from '@/gql';
import {
  MetricAlertRuleDirection,
  MetricAlertRuleMetric,
  MetricAlertRuleSeverity,
  MetricAlertRuleThresholdType,
  MetricAlertRuleType,
} from '@/gql/graphql';
import { useSlugs } from '@/lib/hooks';
import { resolveRangeAndResolution } from '@/lib/hooks/use-date-range-controller';
import { formatDuration } from '@/lib/hooks/use-formatted-duration';
import { useKeepPreviousData } from '@/lib/hooks/use-keep-previous-data';
import { useLayoutQuery } from '@/lib/hooks/use-layout-query';
import { useRefetchOnTick } from '@/lib/hooks/use-refetch-on-tick';
import { useRollingNow } from '@/lib/hooks/use-rolling-now';
import { useNavigate } from '@tanstack/react-router';

// The rule's configuration, revalidated by the route and updated in place, so the Modify sheet
// under it is never torn down. The live, time-windowed state log is RuleStateLogSection's own query.
export const TargetAlertsDetailPage_RuleConfigQuery = graphql(`
  query TargetAlertsDetailPage_RuleConfigQuery(
    $organizationSlug: String!
    $projectSlug: String!
    $targetSlug: String!
    $ruleId: ID!
  ) {
    target(
      reference: {
        bySelector: {
          organizationSlug: $organizationSlug
          projectSlug: $projectSlug
          targetSlug: $targetSlug
        }
      }
    ) {
      id
      metricAlertRule(id: $ruleId) {
        id
        name
        type
        metric
        severity
        state
        enabled
        timeWindowMinutes
        thresholdType
        thresholdValue
        direction
        confirmationMinutes
        channels {
          id
          name
          type
        }
        savedFilter {
          id
          name
          filters {
            operationHashes
            clientFilters {
              name
              versions
            }
            dateRange {
              from
              to
            }
            excludeOperations
            excludeClientFilters
            schemaCoordinates
            operationTypes
          }
        }
        createdAt
        updatedAt
        createdBy {
          id
          displayName
        }
        updatedBy {
          id
          displayName
        }
      }
    }
  }
`);

const TargetAlertsDetailPage_StateLogQuery = graphql(`
  query TargetAlertsDetailPage_StateLogQuery(
    $organizationSlug: String!
    $projectSlug: String!
    $targetSlug: String!
    $ruleId: ID!
    $from: DateTime!
    $to: DateTime!
    $resolution: Int!
  ) {
    target(
      reference: {
        bySelector: {
          organizationSlug: $organizationSlug
          projectSlug: $projectSlug
          targetSlug: $targetSlug
        }
      }
    ) {
      id
      metricAlertRule(id: $ruleId) {
        id
        lastEvaluatedAt
        stateAt(timestamp: $from)
        stateLog(from: $from, to: $to) {
          id
          fromState
          toState
          value
          previousValue
          thresholdValue
          createdAt
        }
      }
      operationsStats(period: { from: $from, to: $to }) {
        ...AlertMetricChart_OperationsStatsFragment
      }
    }
  }
`);

const METRIC_LABEL_BY_TYPE: Record<MetricAlertRuleType, string> = {
  [MetricAlertRuleType.ErrorRate]: 'error rate',
  [MetricAlertRuleType.Latency]: 'latency',
  [MetricAlertRuleType.Traffic]: 'total requests',
};

function formatWindowHuman(minutes: number): string {
  if (minutes >= 24 * 60) {
    const days = minutes / (24 * 60);
    return days === 1 ? '1 day' : `${days} days`;
  }
  if (minutes >= 60) {
    const hours = minutes / 60;
    return hours === 1 ? '1 hour' : `${hours} hours`;
  }
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

function buildDescription(rule: {
  type: MetricAlertRuleType;
  metric?: string | null;
  direction: MetricAlertRuleDirection;
  thresholdType: MetricAlertRuleThresholdType;
  thresholdValue: number;
  timeWindowMinutes: number;
}): string {
  const metricLabel =
    rule.type === MetricAlertRuleType.Latency && rule.metric
      ? `${rule.metric.toLowerCase()} latency`
      : METRIC_LABEL_BY_TYPE[rule.type];
  const dir = rule.direction === MetricAlertRuleDirection.Above ? 'above' : 'below';
  const isRelative = rule.thresholdType === MetricAlertRuleThresholdType.PercentageChange;
  // Fixed-value thresholds carry the metric's unit: ms for latency (rendered as
  // "4.00s" via formatDuration), percent for error rate, bare count for traffic.
  const valueDisplay = isRelative
    ? `${rule.thresholdValue}% (relative)`
    : rule.type === MetricAlertRuleType.Latency
      ? formatDuration(rule.thresholdValue, true)
      : rule.type === MetricAlertRuleType.ErrorRate
        ? `${rule.thresholdValue}%`
        : `${rule.thresholdValue}`;
  return `Fires when ${metricLabel} is ${dir} ${valueDisplay} over the last ${formatWindowHuman(
    rule.timeWindowMinutes,
  )}.`;
}

export function TargetAlertsDetailPage(props: { ruleId: string }) {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  const { ruleId } = props;
  const navigate = useNavigate();

  const [selectedRange, setSelectedRange] = useState('60');
  const retentionInDays = useLayoutQuery('target').data?.organization?.usageRetentionInDays;
  const rangeOptions = useMemo(() => viewRangeOptions(retentionInDays), [retentionInDays]);
  const viewRangeMinutes = viewRangeWithin(rangeOptions, selectedRange);

  const [result] = useQuery({
    query: TargetAlertsDetailPage_RuleConfigQuery,
    variables: { organizationSlug, projectSlug, targetSlug, ruleId },
  });

  const rule = result.data?.target?.metricAlertRule;

  // Only surface the error when there's nothing cached to fall back on; if a
  // cache-and-network refetch errors but we still hold data, we keep showing it.
  if (result.error && !result.data) {
    return (
      <div className="flex h-fit flex-1 items-center justify-center py-28">
        <div className="text-sm text-critical">
          Failed to load alert rule: {result.error.message}
        </div>
      </div>
    );
  }

  if (!rule && (result.fetching || result.stale)) {
    return (
      <div className="flex h-fit flex-1 items-center justify-center py-28">
        <Spinner />
      </div>
    );
  }

  if (!rule) {
    return (
      <NotFound
        variants={{ layout: 'horizontal', illustration: 'connection' }}
        title="Alert rule not found"
        description={resourceAccessDescription}
      />
    );
  }

  return (
    <div className="flex gap-8 pt-7">
      <div className="min-w-0 flex-1 space-y-6">
        <BackLink
          copy="Back to Alerts"
          link={{
            params: {
              organizationSlug,
              projectSlug,
              targetSlug,
            },
            to: '/$organizationSlug/$projectSlug/$targetSlug/alerts/rules',
          }}
        />

        <PageLead description={buildDescription(rule)} title={rule.name} />

        <div className="flex">
          <Select
            aria-label="Time range"
            options={rangeOptions}
            value={viewRangeMinutes}
            onValueChange={setSelectedRange}
          />
        </div>

        <RuleStateLogSection ruleId={rule.id} viewRangeMinutes={viewRangeMinutes} rule={rule} />
      </div>

      <aside className="sticky top-6 w-94 shrink-0 self-start">
        <AlertConditionsPanel
          rule={rule}
          onRuleDeleted={() => {
            void navigate({
              to: '/$organizationSlug/$projectSlug/$targetSlug/alerts/rules',
              params: { organizationSlug, projectSlug, targetSlug },
            });
          }}
        />
      </aside>
    </div>
  );
}

function RuleStateLogSection(props: {
  ruleId: string;
  viewRangeMinutes: string;
  rule: AlertEventsTableRule & {
    createdAt: string;
    metric?: MetricAlertRuleMetric | null;
    severity: MetricAlertRuleSeverity;
  };
}) {
  const { organizationSlug, projectSlug, targetSlug } = useSlugs('target');
  const { ruleId, viewRangeMinutes, rule } = props;

  const now = useRollingNow(ALERTS_POLL_INTERVAL_MS);
  const { from, to, resolution } = useMemo(() => {
    const minutes = parseInt(viewRangeMinutes, 10) || 60;
    const resolved = resolveRangeAndResolution({ from: subMinutes(now, minutes), to: now });
    return {
      from: resolved.range.from.toISOString(),
      to: resolved.range.to.toISOString(),
      resolution: resolved.resolution,
    };
  }, [now, viewRangeMinutes]);

  const [result, reexecuteQuery] = useQuery({
    query: TargetAlertsDetailPage_StateLogQuery,
    variables: { organizationSlug, projectSlug, targetSlug, ruleId, from, to, resolution },
    requestPolicy: 'cache-and-network',
  });
  useRefetchOnTick(now, reexecuteQuery);

  const data = useKeepPreviousData(result.data, result.fetching || result.stale);
  const stateLog = data?.target?.metricAlertRule?.stateLog ?? [];
  const stateAtWindowStart = data?.target?.metricAlertRule?.stateAt;
  // Read from the polling query, not the rule config: the chart's scored window
  // has to advance with each evaluation, and the config query never refetches.
  const lastEvaluatedAt = data?.target?.metricAlertRule?.lastEvaluatedAt;
  const operationsStats = data?.target?.operationsStats ?? null;
  const hasNoData = !data;
  const stateLogStatus =
    result.error && hasNoData ? (
      <div className="py-4 text-sm text-critical">
        Failed to load status transitions: {result.error.message}
      </div>
    ) : result.fetching && hasNoData ? (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    ) : null;

  return (
    <>
      <section className="space-y-2">
        <h2 className="m-0 mb-2 text-sm font-medium text-fg">Status transitions</h2>
        {stateLogStatus ?? (
          <AlertStateTransitionsBar
            stateLog={stateLog}
            from={from}
            to={to}
            initialState={stateAtWindowStart ?? undefined}
            ruleCreatedAt={rule.createdAt}
          />
        )}
      </section>

      <section className="space-y-2">
        <h2 className="m-0 text-sm font-medium text-fg">
          {rule.type === MetricAlertRuleType.ErrorRate
            ? 'Error rate over time'
            : rule.type === MetricAlertRuleType.Latency
              ? 'Latency over time'
              : 'Traffic over time'}
        </h2>
        <AlertMetricChart
          stats={operationsStats}
          loading={result.fetching && hasNoData}
          type={rule.type}
          metric={rule.metric}
          severity={rule.severity}
          thresholdValue={rule.thresholdValue}
          direction={rule.direction}
          thresholdType={rule.thresholdType}
          timeWindowMinutes={rule.timeWindowMinutes}
          evaluatedAt={lastEvaluatedAt}
        />
      </section>

      {stateLogStatus ? null : <AlertEventsTable stateLog={stateLog} rule={rule} />}
    </>
  );
}
