import { run, type Task } from 'graphile-worker';
import { Logger } from '@graphql-hive/logger';
import { AwsClient } from '@hive/cdn-script/aws';
import { createConnectionStringProvider, createPostgresDatabasePool } from '@hive/postgres';
import { bridgeGraphileLogger, createHivePubSub } from '@hive/pubsub';
import {
  configureTracing,
  createAwsCredentialProvider,
  createRedisClient,
  createServer,
  Encryptor,
  generateRdsIamAuthToken,
  registerShutdown,
  reportReadiness,
  sentryInit,
  startHeartbeats,
  startMetrics,
  type TracingInstance,
} from '@hive/service-common';
import { Context } from './context.js';
import { env } from './environment.js';
import { initCdnArtifactCleanupMetrics, type S3Destination } from './lib/cdn-artifacts-cleanup.js';
import { ClickHouseClient } from './lib/clickhouse-client.js';
import { createDeliveryRecorder } from './lib/delivery-recorder.js';
import { createEmailProvider } from './lib/emails/providers.js';
import { schemaProvider } from './lib/schema/provider.js';
import { bridgeFastifyLogger } from './logger.js';
import { createTaskEventEmitter } from './task-events.js';

let tracing: TracingInstance | undefined;
if (env.tracing.enabled) {
  tracing = configureTracing({
    collectorEndpoint: env.tracing.collectorEndpoint,
    serviceName: 'workflows',
  });
  tracing.instrumentNodeFetch();
  tracing.setup();
}

if (env.sentry) {
  sentryInit({
    dist: 'workflows',
    environment: env.environment,
    dsn: env.sentry.dsn,
    release: env.release,
    enabled: !!env.sentry,
  });
}

/**
 * Registered Task Definitions.
 */
const modules: Array<{ task(context: Context): [string, Task] }> = await Promise.all([
  import('./tasks/account-link-confirmation.js'),
  import('./tasks/audit-log-export.js'),
  import('./tasks/email-verification.js'),
  import('./tasks/organization-invitation.js'),
  import('./tasks/organization-ownership-transfer.js'),
  import('./tasks/password-reset.js'),
  import('./tasks/purge-expired-account-link-requests.js'),
  import('./tasks/purge-expired-dedupe-keys.js'),
  import('./tasks/purge-expired-schema-checks.js'),
  import('./tasks/purge-expired-schema-revisions.js'),
  import('./tasks/schema-change-notification.js'),
  import('./tasks/usage-rate-limit-exceeded.js'),
  import('./tasks/usage-rate-limit-warning.js'),
  import('./tasks/schema-proposal-composition.js'),
  import('./tasks/schema-explorer-snapshot-build.js'),
  import('./tasks/evaluate-metric-alert-rules.js'),
  import('./tasks/send-metric-alert-channel-notification.js'),
  import('./tasks/purge-expired-alert-state-log.js'),
  import('./tasks/purge-target-tokens.js'),
  import('./tasks/flush-target-token-last-used.js'),
  import('./tasks/disable-failing-alert-channels.js'),
]);

const logger = new Logger({ level: env.log.level });

const rdsIamTokenGenerator = env.postgres.awsIamAuthEnabled
  ? () =>
      generateRdsIamAuthToken(
        {
          region: env.postgres.awsRegion ?? '',
          hostname: env.postgres.host,
          port: env.postgres.port,
          username: env.postgres.user,
        },
        logger.child({ source: 'RdsIamAuthTokenGenerator' }),
      )
  : undefined;

const pg = await createPostgresDatabasePool({
  connectionParameters: createConnectionStringProvider(env.postgres, rdsIamTokenGenerator),
  additionalInterceptors: tracing ? [tracing.instrumentSlonik()] : [],
});

logger.info({ pid: process.pid }, 'starting workflow service ' + process.pid);

// Build the crontab. The metric-alerts evaluator queries ClickHouse for
// metric windows and the failing-channel sweep reads delivery outcomes from
// it, so their lines are only included when ClickHouse is configured.
// Otherwise the tasks would silently bail on every tick. The state-log purge
// task only touches Postgres so it stays unconditional.
const crontabLines: string[] = [
  '# Flush target token last-used dates every minute',
  '* * * * * flushTargetTokenLastUsed',
  '# Purge expired schema checks every Sunday at 10:00AM',
  '0 10 * * 0 purgeExpiredSchemaChecks',
  '# Every day at 3:00 AM',
  '0 3 * * * purgeExpiredDedupeKeys',
  '# Purge expired account link requests daily at 3:30 AM',
  '30 3 * * * purgeExpiredAccountLinkRequests',
  '# Purge expired schema revisions and orphaned SDL artifacts every Sunday at 11:00 AM',
  '0 11 * * 0 purgeExpiredSchemaRevisions',
];
if (env.clickhouse) {
  // One named queue so two pods never evaluate at once (a tick that overruns the minute, or a
  // retried job, would otherwise race the next cron job into double transitions and duplicate
  // incidents). max=1 because a retry is pointless for a per-minute task: the next cron job does
  // the same work, and a backlog of retries is exactly what fuels that race.
  crontabLines.push(
    '# Evaluate metric alert rules every minute',
    '* * * * * evaluateMetricAlertRules ?queue=metric-alerts&max=1',
    // Once an hour is enough for a 48-hour rule; max=1 because the next tick repeats the work.
    '# Disable alert channels that have been failing for 48 hours',
    '0 * * * * disableFailingAlertChannels ?max=1',
  );
} else {
  logger.warn(
    'ClickHouse not configured — metric alert rules will not be evaluated, outbound ' +
      'deliveries will not be recorded and failing alert channels will not be disabled. ' +
      'Set CLICKHOUSE=1 and the CLICKHOUSE_* env vars to enable.',
  );
}
crontabLines.push(
  '# Purge expired alert state log entries daily at 4:00 AM',
  '0 4 * * * purgeExpiredAlertStateLog',
);
const crontab = crontabLines.join('\n');

const stopHttpHeartbeat = env.httpHeartbeat
  ? startHeartbeats({
      enabled: true,
      endpoint: env.httpHeartbeat.endpoint,
      intervalInMS: 20_000,
      onError: error => logger.error({ error }, 'Heartbeat failed.'),
      isReady: () => true,
    })
  : null;

const server = await createServer({
  sentryErrorHandler: !!env.sentry,
  name: 'workflows',
  log: logger,
});

const redis = await createRedisClient(env.redis, {
  logger: server.log.child({ source: 'Redis' }),
});

const redisSubscriber = await createRedisClient(env.redis, {
  logger: server.log.child({ source: 'RedisSubscribe' }),
});

const pubSub = createHivePubSub({
  publisher: redis,
  subscriber: redisSubscriber,
});

const clickhouse = env.clickhouse
  ? new ClickHouseClient(env.clickhouse, logger.child({ source: 'ClickHouse' }))
  : null;
const deliveries = createDeliveryRecorder(clickhouse, logger.child({ source: 'Deliveries' }));

const encryptor = env.encryptionSecret ? new Encryptor(env.encryptionSecret) : null;
if (!encryptor) {
  logger.warn(
    'ENCRYPTION_SECRET not configured — Slack metric alert notifications will be skipped. ' +
      'Set it to the same value as the API service to enable.',
  );
}

const s3Logger = logger.child({ source: 'S3' });
const s3ClientLogger = {
  log: (message: string) => s3Logger.debug(message),
  warn: (error: unknown) => s3Logger.debug({ error }, 'S3 request attempt failed'),
};

function createS3Destination(config: NonNullable<typeof env.s3>): S3Destination {
  return {
    client: new AwsClient(
      config.credentials
        ? { ...config.credentials, service: 's3', logger: s3ClientLogger }
        : {
            credentialProvider: createAwsCredentialProvider(),
            service: 's3',
            logger: s3ClientLogger,
          },
    ),
    endpoint: config.endpoint,
    bucket: config.bucketName,
  };
}

const s3Destinations = env.s3
  ? [env.s3, ...(env.s3Mirror ? [env.s3Mirror] : [])].map(createS3Destination)
  : null;
if (s3Destinations) {
  initCdnArtifactCleanupMetrics(s3Destinations);
  modules.push(await import('./tasks/delete-target-cdn-artifacts.js'));
} else {
  logger.warn(
    'S3 not configured — the CDN artifacts of deleted targets will not be removed and their ' +
      'cleanup jobs stay queued. Set the S3_* env vars to the same values as the API service to enable.',
  );
}

const context: Context = {
  logger,
  email: createEmailProvider(env.email.provider, env.email.emailFrom),
  pg,
  clickhouse,
  deliveries,
  release: env.release,
  requestBroker: env.requestBroker,
  redis,
  schema: schemaProvider({
    logger,
    schemaServiceUrl: env.schema.serviceUrl,
  }),
  pubSub,
  webAppUrl: env.webAppUrl,
  crypto: encryptor,
  metricAlertsHeartbeatEndpoint: env.metricAlertsHeartbeat?.endpoint ?? null,
  s3Destinations,
};

server.route({
  method: ['GET', 'HEAD'],
  url: '/_health',
  handler(_req, res) {
    void res.status(200).send();
  },
});

server.route({
  method: ['GET', 'HEAD'],
  url: '/_readiness',
  handler(_, res) {
    reportReadiness(true);
    void res.status(200).send();
  },
});

if (context.email.id === 'mock') {
  server.route({
    method: ['GET'],
    url: '/_history',
    handler(req, res) {
      const query = new URLSearchParams(req.query as any);
      const after = query.get('after');
      if (after) {
        return void res
          .status(200)
          .send(context.email.history.filter(h => h.date > new Date(after)));
      }
      void res.status(200).send(context.email.history);
    },
  });
}

await server.listen({
  port: env.http.port,
  host: env.http.host,
  ipv6Only: env.http.ipv6Only,
});

const shutdownMetrics = env.prometheus
  ? await startMetrics(env.prometheus.labels.instance, {
      port: env.prometheus.port,
      host: env.http.host,
      ipv6Only: env.http.ipv6Only,
    })
  : null;

const runner = await run({
  logger: bridgeGraphileLogger(logger),
  crontab,
  pgPool: pg.getPgPoolCompat(),
  taskList: Object.fromEntries(modules.map(module => module.task(context))),
  noHandleSignals: true,
  events: createTaskEventEmitter(),
  noPreparedStatements: true,
});

registerShutdown({
  logger: bridgeFastifyLogger(logger),
  async onShutdown() {
    try {
      if (tracing) {
        logger.info('Flushing tracing spans.');
        await tracing.shutdown();
      }
      logger.info('Stopping task runner.');
      await runner.stop();
      logger.info('Task runner shutdown successful.');
      logger.info('Shutdown postgres connection.');
      await pg.end();
      logger.info('Shutdown postgres connection successful.');
      logger.info('Shutdown redis connection.');
      await Promise.all([redis.quit(), redisSubscriber.quit()]);
      if (shutdownMetrics) {
        logger.info('Stopping prometheus endpoint');
        await shutdownMetrics();
        logger.info('Stopping prometheus endpoint successful.');
      }
      if (stopHttpHeartbeat) {
        logger.info('Stop HTTP heartbeat');
        stopHttpHeartbeat();
        logger.info('HTTP heartbeat stopped');
      }
      logger.info('Stopping HTTP server');
      await server.close();
      logger.info('HTTP server stopped');
    } catch (error: unknown) {
      logger.error({ error }, 'Unexpected error occurred');
      process.exit(1);
    }
  },
});
