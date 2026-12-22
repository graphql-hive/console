import DataLoader from 'dataloader';
import { Injectable, Scope } from 'graphql-modules';
import { LRUCache } from 'lru-cache';
import { traceFn } from '@hive/service-common';
import type { DateRangeInput } from '../../../__generated__/types';
import type { DateRange } from '../../../shared/entities';
import { PeriodOutsideRetentionError } from '../../../shared/errors';
import type { Listify, Optional } from '../../../shared/helpers';
import { cache, createPeriod, parseDateRangeInput } from '../../../shared/helpers';
import { Session } from '../../auth/lib/authz';
import { Logger } from '../../shared/providers/logger';
import type {
  OrganizationSelector,
  ProjectSelector,
  TargetSelector,
} from '../../shared/providers/storage';
import { Storage } from '../../shared/providers/storage';
import { TargetStore } from '../../target/providers/target-store';
import { defaultUsagePeriodDays, retentionBoundary } from '../lib/usage-retention';
import { FieldMetricsState, OperationsReader } from './operations-reader';

const DAY_IN_MS = 86_400_000;
const lru = new LRUCache<string, boolean>({
  max: 500,
  ttl: 30 * DAY_IN_MS,
  allowStale: false,
});

async function hasCollectedOperationsCached(target: string, checkFn: () => Promise<boolean>) {
  if (lru.get(target)) {
    return true;
  }

  const collected = await checkFn();

  if (collected) {
    lru.set(target, true);
  }

  return collected;
}

interface ReadFieldStatsInput extends TargetSelector {
  type: string;
  field: string;
  argument?: string;
  period: DateRange;
}

interface ReadFieldStatsOutput {
  type: string;
  field: string;
  argument?: string;
  period: DateRange;
  count: number;
  percentage: number;
}

/**
 * Responsible for auth checks.
 * Talks to Storage.
 */
@Injectable({
  scope: Scope.Operation,
  global: true,
})
export class OperationsManager {
  private logger: Logger;
  private requestsOverTimeOfTargetsLoader: DataLoader<
    {
      targets: readonly string[];
      period: DateRange;
      resolution: number;
    },
    {
      [target: string]: {
        date: any;
        value: number;
      }[];
    },
    string
  >;

  constructor(
    logger: Logger,
    private session: Session,
    private reader: OperationsReader,
    private storage: Storage,
    private targetStore: TargetStore,
  ) {
    this.logger = logger.child({ source: 'OperationsManager' });

    this.requestsOverTimeOfTargetsLoader = new DataLoader(
      async selectors => {
        const results = await this.reader.requestsOverTimeOfTargets(selectors);

        return results;
      },
      {
        cacheKeyFn(selector) {
          return `${selector.period.from.toISOString()};${selector.period.to.toISOString()};${
            selector.resolution
          };${selector.targets.join(',')}}`;
        },
        batchScheduleFn: callback => setTimeout(callback, 100),
      },
    );
  }

  async getOperation(args: { hash: string } & TargetSelector) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: args.organizationId,
      params: {
        organizationId: args.organizationId,
        projectId: args.projectId,
      },
    });

    return await this.reader.readOperation({
      targetIds: [args.targetId],
      hash: args.hash,
    });
  }

  async readMonthlyUsage({ organizationId }: OrganizationSelector) {
    this.logger.info('Reading monthly usage (organization=%s)', organizationId);
    await this.session.assertPerformAction({
      action: 'billing:describe',
      organizationId: organizationId,
      params: {
        organizationId: organizationId,
      },
    });

    return this.reader.readMonthlyUsage({ organization: organizationId });
  }

  // One organization read per request, and one "now" for every check in it.
  @cache<OrganizationSelector>(({ organizationId }) => organizationId)
  private async getUsageRetentionWindow({ organizationId }: OrganizationSelector) {
    const organization = await this.storage.getOrganization({ organizationId });
    const retentionInDays = organization.monthlyRateLimit.retentionInDays;
    return {
      retentionInDays,
      earliestFrom: retentionBoundary({ now: new Date(), retentionInDays }),
    };
  }

  // Fails a usage read that starts before the organization's retention, on every instance.
  async assertPeriodWithinRetention({
    organizationId,
    period,
  }: OrganizationSelector & { period: DateRange }): Promise<void> {
    const { retentionInDays, earliestFrom } = await this.getUsageRetentionWindow({
      organizationId,
    });
    if (period.from.getTime() < earliestFrom.getTime()) {
      throw new PeriodOutsideRetentionError(retentionInDays);
    }
  }

  // The caller's period, checked, or the explorer's default: a month, capped at the retention.
  async usagePeriod(
    { organizationId }: OrganizationSelector,
    input: DateRangeInput | null | undefined,
  ): Promise<DateRange> {
    if (input) {
      const period = parseDateRangeInput(input);
      await this.assertPeriodWithinRetention({ organizationId, period });
      return period;
    }
    const { retentionInDays } = await this.getUsageRetentionWindow({ organizationId });
    return createPeriod(`${defaultUsagePeriodDays(retentionInDays)}d`);
  }

  async countUniqueOperations({
    organizationId: organization,
    projectId: project,
    targetId: target,
    period,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
  } & TargetSelector) {
    this.logger.info('Counting unique operations (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return await this.reader.countUniqueDocuments({
      target,
      period,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
    });
  }

  async hasCollectedOperations({
    organizationId: organization,
    projectId: project,
    targetId: target,
  }: TargetSelector) {
    this.logger.info('Checking existence of collected operations (target=%s)', target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });

    return hasCollectedOperationsCached(target, () =>
      this.reader.hasCollectedOperations({
        target,
      }),
    );
  }

  async hasCollectedSubscriptionOperations({
    organizationId: organization,
    projectId: project,
    targetId: target,
  }: TargetSelector) {
    this.logger.info('Checking existence of collected subscription operations (target=%s)', target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });

    return this.reader.getHasCollectedSubscriptionOperations({
      target,
    });
  }

  async countResolutionsAtSchemaCoordinate({
    organizationId,
    projectId,
    targetId,
    period,
    schemaCoordinate,
  }: {
    period: DateRange;
    schemaCoordinate: string;
  } & Listify<TargetSelector, 'targetId'>) {
    this.logger.info(
      'Counting resolutions with schema coordinate (period=%o, target=%s, coordinate=%s)',
      period,
      targetId,
      schemaCoordinate,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId,
      params: {
        organizationId,
        projectId,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId, period });
    return this.reader
      .countCoordinateResolutions({
        targetIds: Array.isArray(targetId) ? targetId : [targetId],
        period,
        schemaCoordinate,
      })
      .then(r => r[schemaCoordinate]);
  }

  async countRequestsWithSchemaCoordinate({
    organizationId,
    projectId,
    targetId,
    period,
    schemaCoordinate,
  }: {
    period: DateRange;
    schemaCoordinate: string;
  } & Listify<TargetSelector, 'targetId'>) {
    this.logger.info(
      'Counting requests with schema coordinate (period=%o, target=%s, coordinate=%s)',
      period,
      targetId,
      schemaCoordinate,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId,
      params: {
        organizationId,
        projectId,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId, period });

    return this.reader
      .countCoordinate({
        targetIds: Array.isArray(targetId) ? targetId : [targetId],
        period,
        schemaCoordinate,
      })
      .then(r => r[schemaCoordinate]);
  }

  async countFailuresWithSchemaCoordinate({
    organizationId,
    projectId,
    targetId,
    period,
    schemaCoordinate,
  }: {
    period: DateRange;
    schemaCoordinate: string;
  } & Listify<TargetSelector, 'targetId'>) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId,
      params: {
        organizationId,
        projectId,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId, period });
    return this.reader
      .countCoordinateFailure({
        targetIds: Array.isArray(targetId) ? targetId : [targetId],
        period,
        schemaCoordinate,
      })
      .then(value => value[schemaCoordinate]);
  }

  async countRequestsAndFailures({
    organizationId: organization,
    projectId: project,
    targetId: target,
    period,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
  } & Listify<TargetSelector, 'targetId'>) {
    this.logger.info('Counting requests and failures (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader
      .countRequests({
        target,
        period,
        operations,
        clients,
        clientVersionFilters,
        excludeOperations,
        excludeClientVersionFilters,
        coordinateScopes,
        operationTypes,
      })
      .then(r => r.total);
  }

  async countRequests({
    organizationId: organization,
    projectId: project,
    targetId: target,
    period,
  }: {
    period: DateRange;
  } & Listify<TargetSelector, 'targetId'>): Promise<number> {
    this.logger.info('Counting requests (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.countOperationsWithoutDetails({
      target,
      period,
    });
  }

  async countRequestsOfProject({
    organizationId: organization,
    projectId: project,
    period,
  }: {
    period: DateRange;
  } & ProjectSelector): Promise<number> {
    this.logger.info('Counting requests of project (period=%o, project=%s)', period, project);
    const targets = await this.targetStore.getTargetIdsOfProject({
      organizationId: organization,
      projectId: project,
    });
    return this.countRequests({
      organizationId: organization,
      projectId: project,
      targetId: targets,
      period,
    });
  }

  async countFailures({
    organizationId: organization,
    projectId: project,
    targetId: target,
    period,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
  } & TargetSelector) {
    this.logger.info('Counting failures (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.countFailures({
      target,
      period,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
    });
  }

  async readFieldStats(input: ReadFieldStatsInput): Promise<ReadFieldStatsOutput>;
  async readFieldStats(
    input: Optional<ReadFieldStatsInput, 'field'>,
  ): Promise<Optional<ReadFieldStatsOutput, 'field'>>;
  async readFieldStats(input: ReadFieldStatsInput): Promise<ReadFieldStatsOutput> {
    const {
      type,
      field,
      argument,
      period,
      organizationId: organization,
      projectId: project,
      targetId: target,
    } = input;
    this.logger.info('Counting a field (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    const [totalField, total] = await Promise.all([
      this.reader.countField({
        type,
        field,
        argument,
        target,
        period,
      }),
      this.reader.countOperationsWithoutDetails({ target, period }),
    ]);

    return {
      type,
      field,
      argument,
      period,
      count: totalField,
      percentage: total === 0 ? 0 : (totalField / total) * 100,
    };
  }

  async readFieldListStats({
    fields,
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    excludedClients,
  }: {
    fields: ReadonlyArray<{
      type: string;
      field?: string | null;
      argument?: string | null;
    }>;
    period: DateRange;
    excludedClients?: readonly string[];
  } & Listify<TargetSelector, 'targetId'>) {
    this.logger.info(
      'Counting fields (period=%o, target=%s, excludedClients=%s)',
      period,
      target,
      excludedClients?.join(', ') ?? 'none',
    );

    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.readFieldListStats({
      fields,
      period,
      targetIds: Array.isArray(target) ? target : [target],
      excludedClients: excludedClients ?? null,
    });
  }

  async readOperationsStats({
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
    schemaCoordinate,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
    schemaCoordinate?: string;
  } & TargetSelector) {
    this.logger.info('Reading operations stats (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    // Maybe it needs less data
    return this.reader.readUniqueDocuments({
      target,
      period,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
      schemaCoordinate,
    });
  }

  async readRequestsOverTimeOfProject({
    period,
    resolution,
    organizationId: organization,
    projectId: project,
  }: {
    period: DateRange;
    resolution: number;
  } & ProjectSelector): Promise<
    Array<{
      date: any;
      value: number;
    }>
  > {
    this.logger.debug(
      'Reading requests over time of project (period=%o, resolution=%s, project=%s)',
      period,
      resolution,
      project,
    );
    const targets = await this.targetStore.getTargetIdsOfProject({
      organizationId: organization,
      projectId: project,
    });

    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    const groups = await this.requestsOverTimeOfTargetsLoader.load({
      targets,
      period,
      resolution,
    });

    // Because we get data for each target separately, we need to sum(targets) per date
    // All dates are the same for all targets as we use `toStartOfInterval` function of clickhouse under the hood,
    // with the same interval value.
    // The `toStartOfInterval` function gives back the same output for data time points within the same interval window.
    // Let's say that interval is 10 minutes.
    // `2023-21-10 21:37` and `2023-21-10 21:38` are within 21:30 and 21:40 window, so the output will be `2023-21-10 21:30`.
    const dataPointsAggregator = new Map<number, number>();

    for (const target in groups) {
      const targetDataPoints = groups[target];

      for (const dataPoint of targetDataPoints) {
        const existing = dataPointsAggregator.get(dataPoint.date);

        if (existing == null) {
          dataPointsAggregator.set(dataPoint.date, dataPoint.value);
        } else {
          dataPointsAggregator.set(dataPoint.date, existing + dataPoint.value);
        }
      }
    }

    return Array.from(dataPointsAggregator.entries())
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => a.date - b.date);
  }

  async readRequestsOverTimeOfTargets({
    period,
    resolution,
    organizationId: organization,
    projectId: project,
    targets,
  }: {
    period: DateRange;
    resolution: number;
    targets: string[];
  } & ProjectSelector) {
    this.logger.debug(
      'Reading requests over time of targets (period=%o, resolution=%s, targets=%s)',
      period,
      resolution,
      targets.join(';'),
    );

    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.requestsOverTimeOfTargetsLoader.load({
      targets,
      period,
      resolution,
    });
  }

  async readRequestsOverTime({
    period,
    resolution,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
    schemaCoordinate,
  }: {
    period: DateRange;
    resolution: number;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
    schemaCoordinate?: string;
  } & TargetSelector) {
    this.logger.info(
      'Reading requests over time (period=%o, resolution=%s, target=%s)',
      period,
      resolution,
      target,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.requestsOverTime({
      target,
      period,
      resolution,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
      schemaCoordinate,
    });
  }

  async readFailuresOverTime({
    period,
    resolution,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
  }: {
    period: DateRange;
    resolution: number;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
  } & TargetSelector) {
    this.logger.info(
      'Reading failures over time (period=%o, resolution=%s, target=%s)',
      period,
      resolution,
      target,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.failuresOverTime({
      target,
      period,
      resolution,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
    });
  }

  @cache<
    {
      period: DateRange;
    } & TargetSelector
  >(selector => JSON.stringify(selector))
  @traceFn('OperationManager.readErrorCodesOverTimeAtSchemaCoordinate', {
    initAttributes: input => ({
      'hive.organization.id': input.organizationId,
      'hive.project.id': input.projectId,
      'hive.target.id': input.targetId,
    }),
  })
  async readErrorCodesOverTimeAtSchemaCoordinate({
    period,
    resolution,
    organizationId: organization,
    projectId: project,
    targetId: target,
    schemaCoordinate,
  }: {
    period: DateRange;
    resolution: number;
    operations?: readonly string[];
    schemaCoordinate: string;
  } & TargetSelector): Promise<
    {
      code: string;
      date: number;
      count: number;
    }[]
  > {
    this.logger.info(
      'Reading error codes over time (period=%o, resolution=%s, target=%s, schemaCoordinate=%s)',
      period,
      resolution,
      target,
      schemaCoordinate,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.errorCodesOverTimeAtSchemaCoordinate({
      target,
      period,
      resolution,
      schemaCoordinate,
    });
  }

  async readDurationOverTime({
    period,
    resolution,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
  }: {
    period: DateRange;
    resolution: number;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
  } & TargetSelector) {
    this.logger.info(
      'Reading duration over time (period=%o, resolution=%s, target=%s)',
      period,
      resolution,
      target,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.durationOverTime({
      target,
      period,
      resolution,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
    });
  }

  async readCoordinatesOverTime({
    targetId,
    projectId,
    organizationId,
    period,
    resolution,
    schemaCoordinate,
  }: {
    period: DateRange;
    resolution: number;
    schemaCoordinate: string;
  } & TargetSelector) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId,
      params: {
        organizationId,
        projectId,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId, period });

    return this.reader.getCoordinatesOverTime({
      period,
      resolution,
      schemaCoordinate,
      targetId,
    });
  }

  async readCoordinateFailuresOverTime({
    targetId,
    organizationId,
    projectId,
    period,
    resolution,
    schemaCoordinate,
  }: {
    period: DateRange;
    resolution: number;
    schemaCoordinate: string;
  } & TargetSelector) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId,
      params: {
        organizationId,
        projectId,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId, period });

    return this.reader.getCoordinateFailuresOverTime({
      period,
      resolution,
      schemaCoordinate,
      targetId,
    });
  }

  async readGeneralDurationPercentiles({
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
  } & TargetSelector) {
    this.logger.info('Reading overall duration percentiles (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.generalDurationPercentiles({
      target,
      period,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
    });
  }

  @cache<{ period: DateRange } & TargetSelector>(selector => JSON.stringify(selector))
  async readDetailedDurationMetrics({
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
    schemaCoordinate,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
    schemaCoordinate?: string;
  } & TargetSelector) {
    this.logger.info(
      'Reading detailed duration percentiles (period=%o, target=%s, clientFilter=%s)',
      period,
      target,
      clients,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.durationMetrics({
      target,
      period,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
      schemaCoordinate,
    });
  }

  async readUniqueClients({
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    operations,
    clients,
    clientVersionFilters,
    excludeOperations,
    excludeClientVersionFilters,
    coordinateScopes,
    operationTypes,
    schemaCoordinate,
  }: {
    period: DateRange;
    operations?: readonly string[];
    clients?: readonly string[];
    clientVersionFilters?: readonly { clientName: string; versions: readonly string[] | null }[];
    excludeOperations?: boolean;
    excludeClientVersionFilters?: boolean;
    coordinateScopes?: ReadonlyArray<readonly string[]>;
    operationTypes?: readonly string[];
    schemaCoordinate?: string;
  } & TargetSelector) {
    this.logger.info('Counting unique clients (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.countUniqueClients({
      target,
      period,
      operations,
      clients,
      clientVersionFilters,
      excludeOperations,
      excludeClientVersionFilters,
      coordinateScopes,
      operationTypes,
      schemaCoordinate,
    });
  }

  async readClientStatsOfTargets(
    args: { targetIds: readonly string[]; period: DateRange } & ProjectSelector,
  ): Promise<{ clients: Array<{ name: string; count: number }>; totalRequests: number }> {
    this.logger.info(
      'Read client stats of targets (period=%o, targets=%o)',
      args.period,
      args.targetIds,
    );

    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: args.organizationId,
      params: {
        organizationId: args.organizationId,
        projectId: args.projectId,
      },
    });

    await this.assertPeriodWithinRetention({
      organizationId: args.organizationId,
      period: args.period,
    });

    const requestedTargetIds = new Set(args.targetIds);
    const projectTargetIds = await this.targetStore.getTargetIdsOfProject({
      organizationId: args.organizationId,
      projectId: args.projectId,
    });
    const targetIds = projectTargetIds.filter(id => requestedTargetIds.has(id));

    if (targetIds.length === 0) {
      return { clients: [], totalRequests: 0 };
    }

    const [clients, totalRequests] = await Promise.all([
      this.reader.readUniqueClientNames({ target: targetIds, period: args.period }),
      this.reader.countOperationsWithoutDetails({ target: targetIds, period: args.period }),
    ]);

    return { clients, totalRequests };
  }

  async readClientVersions({
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    clientName,
    limit,
  }: {
    period: DateRange;
    clientName: string;
    limit: number;
  } & TargetSelector) {
    this.logger.info('Read client versions (period=%o, target=%s)', period, target);
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.readClientVersions({
      target,
      period,
      limit,
      clientName,
    });
  }

  async countClientVersions({
    period,
    organizationId: organization,
    projectId: project,
    targetId: target,
    clientName,
  }: {
    period: DateRange;
    clientName: string;
  } & TargetSelector) {
    this.logger.info(
      'Count client versions (period=%o, target=%s, client=%s)',
      period,
      target,
      clientName,
    );
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.countClientVersions({
      target,
      period,
      clientName,
    });
  }

  private clientNamesPerCoordinateOfTypeDataLoaderCache = new Map<
    string,
    DataLoader<string, Set<string>>
  >();

  private getClientNamesPerCoordinateLoader(args: { target: string; period: DateRange }) {
    // Stores a DataLoader per target and date range
    // A many type names can share the same DataLoader as long as they share the same target and date range.
    const cacheKey = [args.target, args.period.from, args.period.to].join('__');
    let loader = this.clientNamesPerCoordinateOfTypeDataLoaderCache.get(cacheKey);

    if (loader == null) {
      loader = new DataLoader<string, Set<string>>(coordinates => {
        const promise = this.reader.getClientNamesPerCoorinateOfTypes(
          args.target,
          args.period,
          coordinates,
        );
        return Promise.all(
          coordinates.map(coordinate =>
            promise.then(res => res.get(coordinate) ?? new Set<string>()),
          ),
        );
      });
      this.clientNamesPerCoordinateOfTypeDataLoaderCache.set(cacheKey, loader);
    }

    return loader;
  }

  /**
   * Receive a list of clients that queried a specific schema coordinate.
   * Uses DataLoader underneath for batching.
   */
  async getClientNamesPerCoordinateOfType(
    args: {
      period: DateRange;
      schemaCoordinate: string;
    } & TargetSelector,
  ) {
    await this.assertPeriodWithinRetention({
      organizationId: args.organizationId,
      period: args.period,
    });
    const loader = this.getClientNamesPerCoordinateLoader({
      target: args.targetId,
      period: args.period,
    });

    return Array.from(await loader.load(args.schemaCoordinate));
  }

  private topOperationForTypeDataLoaderCache = new Map<
    string,
    DataLoader<
      string,
      Array<{
        operationName: string;
        operationHash: string;
        count: number;
      }>
    >
  >();

  private getTopOperationForTypeLoader(args: { target: string; period: DateRange; limit: number }) {
    // Stores a DataLoader per target, date range and limit
    // A many type names can share the same DataLoader as long as they share the same target, date range and limit.
    const cacheKey = [args.target, args.limit, args.period.from, args.period.to].join('__');
    let loader = this.topOperationForTypeDataLoaderCache.get(cacheKey);

    if (loader == null) {
      loader = new DataLoader<
        string,
        Array<{
          operationName: string;
          operationHash: string;
          count: number;
        }>
      >(async coordinates => {
        const typeNames = coordinates
          .map(coordinate => coordinate.split('.')[0])
          .filter(
            // Remove duplicates
            (value, index, self) => self.indexOf(value) === index,
          );
        try {
          const result = await this.reader.getTopOperationsForTypes({
            targetId: args.target,
            period: args.period,
            limit: args.limit,
            typeNames,
          });

          return coordinates.map(coordinate => {
            return result.get(coordinate) ?? [];
          });
        } catch (error) {
          return coordinates.map(() => error as Error);
        }
      });
      this.topOperationForTypeDataLoaderCache.set(cacheKey, loader);
    }

    return loader;
  }

  async getTopOperationForCoordinate(args: {
    targetId: string;
    projectId: string;
    organizationId: string;
    period: DateRange;
    limit: number;
    coordinate: string;
  }) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: args.organizationId,
      params: {
        organizationId: args.organizationId,
        projectId: args.projectId,
      },
    });
    await this.assertPeriodWithinRetention({
      organizationId: args.organizationId,
      period: args.period,
    });

    const loader = this.getTopOperationForTypeLoader({
      target: args.targetId,
      period: args.period,
      limit: args.limit,
    });

    return Array.from((await loader.load(args.coordinate)) ?? []);
  }

  async getReportedSchemaCoordinates(args: {
    targetId: string;
    projectId: string;
    organizationId: string;
    period: DateRange;
  }): Promise<Set<string>> {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: args.organizationId,
      params: {
        organizationId: args.organizationId,
        projectId: args.projectId,
      },
    });
    await this.assertPeriodWithinRetention({
      organizationId: args.organizationId,
      period: args.period,
    });

    return this.reader.getReportedSchemaCoordinates({
      target: args.targetId,
      period: args.period,
    });
  }

  async hasOperationsForOrganization(selector: OrganizationSelector): Promise<boolean> {
    this.logger.info(
      'Checking existence of collected operations (organization=%s)',
      selector.organizationId,
    );
    const targets = await this.targetStore.getTargetIdsOfOrganization(selector);

    if (targets.length === 0) {
      return false;
    }

    const hasCollectedOperations = await this.reader.hasCollectedOperations({ target: targets });

    if (hasCollectedOperations) {
      await this.storage.completeGetStartedStep({
        organizationId: selector.organizationId,
        step: 'reportingOperations',
      });
      return true;
    }

    return false;
  }

  /**
   * Returns a collection of all schema coordinates for a given target AND type, with the number of calls to each coordinate.
   */
  @cache<
    {
      period: DateRange;
      typename: string;
    } & TargetSelector
  >(selector => JSON.stringify(selector))
  async countCoordinatesOfType({
    period,
    targetId: target,
    projectId: project,
    organizationId: organization,
    typename,
  }: {
    period: DateRange;
    typename: string;
  } & TargetSelector) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });
    const [rows, errorRows] = await Promise.all([
      this.reader.countCoordinatesOfType({
        target,
        period,
        typename,
      }),
      this.reader.countErrorCoordinatesOfType({
        target,
        period,
        typename,
      }),
    ]);

    const records: {
      [coordinate: string]: {
        total: number;
        isUsed: boolean;
        totalResolutions?: number | null;
        errorTotal?: number;
      };
    } = {};

    for (const row of rows) {
      records[row.coordinate] = {
        total: row.total,
        totalResolutions: row.totalResolutions,
        isUsed: row.total > 0,
      };
    }

    if (errorRows) {
      for (const row of errorRows) {
        if (records[row.coordinate]) {
          records[row.coordinate].errorTotal ??= row.total;
        }
      }
    }

    return records;
  }

  /**
   * Returns a collection of all schema coordinates for a given target, with the number of calls to each coordinate.
   */
  @cache<
    {
      period: DateRange;
    } & TargetSelector
  >(selector => JSON.stringify(selector))
  @traceFn('OperationManager.countCoordinatesOfTarget', {
    initAttributes: input => ({
      'hive.organization.id': input.organizationId,
      'hive.project.id': input.projectId,
      'hive.target.id': input.targetId,
    }),
  })
  async countCoordinatesOfTarget({
    period,
    targetId: target,
    projectId: project,
    organizationId: organization,
  }: {
    period: DateRange;
  } & TargetSelector) {
    this.logger.debug(
      'Count coordinates of target. (organizationId=%s, projectId=%s, targetId=%s, period=%o)',
      organization,
      project,
      target,
      period,
    );

    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    const rows = await this.reader.countCoordinatesOfTarget({
      target,
      period,
    });

    this.logger.debug(
      '%d coordinates found. (organizationId=%s, projectId=%s, targetId=%s, period=%o)',
      rows.length,
      organization,
      project,
      target,
      period,
    );

    const records: {
      [coordinate: string]: {
        total: number;
        isUsed: boolean;
      };
    } = {};

    for (const row of rows) {
      records[row.coordinate] = {
        total: row.total,
        isUsed: row.total > 0,
      };
    }

    return records;
  }

  @cache<
    {
      period: DateRange;
    } & TargetSelector
  >(selector => JSON.stringify(selector))
  @traceFn('OperationManager.errorCodesAtSchemaCoordinate', {
    initAttributes: input => ({
      'hive.organization.id': input.organizationId,
      'hive.project.id': input.projectId,
      'hive.target.id': input.targetId,
    }),
  })
  async errorCodesAtSchemaCoordinate({
    period,
    targetId: target,
    projectId: project,
    organizationId: organization,
    schemaCoordinate,
  }: {
    period: DateRange;
    schemaCoordinate: string;
  } & TargetSelector) {
    await this.session.assertPerformAction({
      action: 'project:describe',
      organizationId: organization,
      params: {
        organizationId: organization,
        projectId: project,
      },
    });
    await this.assertPeriodWithinRetention({ organizationId: organization, period });

    return this.reader.errorCodesAtSchemaCoordinate({
      period,
      target,
      schemaCoordinate,
    });
  }

  @cache<{
    targetId: string;
  }>(({ targetId }) => targetId)
  @traceFn('OperationManager.fieldLevelMetricsDisplayState', {
    initAttributes: input => ({
      'hive.target.id': input.targetId,
    }),
  })
  async fieldLevelMetricsDisplayState({ targetId }: { organizationId: string; targetId: string }) {
    const state = await this.reader.coordinatesDataSyncedCheck({
      targetId,
    });
    const mappings = {
      [FieldMetricsState.HISTORY_MISSING]: 'ON_WITH_WARNING' as const,
      [FieldMetricsState.IN_SYNC]: 'ON' as const,
      [FieldMetricsState.NO_DATA]: 'OFF' as const,
    };
    return mappings[state];
  }
}

export enum FieldLevelMetricsDisplayState {
  ON,
  OFF,
  ON_WITH_WARNING,
}
