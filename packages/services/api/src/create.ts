import { CONTEXT, createApplication, Provider, Scope } from 'graphql-modules';
import { PostgresDatabasePool } from '@hive/postgres';
import { Encryptor } from '@hive/service-common';
import { TaskScheduler } from '@hive/workflows/kit';
import { adminModule } from './modules/admin';
import { alertsModule } from './modules/alerts';
import { METRIC_ALERT_RULES_ENABLED } from './modules/alerts/providers/metric-alert-rules-flag-token';
import { appDeploymentsModule } from './modules/app-deployments';
import { APP_DEPLOYMENTS_ENABLED } from './modules/app-deployments/providers/app-deployments-enabled-token';
import { auditLogsModule } from './modules/audit-logs';
import { AuditLogApiConfig } from './modules/audit-logs/providers/audit-log-api-config';
import { AuditLogRecorder } from './modules/audit-logs/providers/audit-log-recorder';
import { AuditLogS3Config } from './modules/audit-logs/providers/audit-logs-manager';
import { authModule } from './modules/auth';
import { Session } from './modules/auth/lib/authz';
import { cdnModule } from './modules/cdn';
import { AwsClient } from './modules/cdn/providers/aws';
import type { S3CredentialProvider } from './modules/cdn/providers/aws';
import { CDN_CONFIG, CDNConfig } from './modules/cdn/providers/tokens';
import { collectionModule } from './modules/collection';
import { commerceModule } from './modules/commerce';
import {
  CommerceConfig,
  provideCommerceConfig,
} from './modules/commerce/providers/commerce-client';
import { deliveriesModule } from './modules/deliveries';
import { graphModule } from './modules/graph';
import { integrationsModule } from './modules/integrations';
import {
  GITHUB_APP_CONFIG,
  GitHubApplicationConfig,
} from './modules/integrations/providers/github-integration-manager';
import { labModule } from './modules/lab';
import { oidcIntegrationsModule } from './modules/oidc-integrations';
import { OIDCIntegrationConfig } from './modules/oidc-integrations/providers/oidc-integration-config';
import { operationsModule } from './modules/operations';
import { CLICKHOUSE_CONFIG, ClickHouseConfig } from './modules/operations/providers/tokens';
import { OTEL_TRACING_ENABLED } from './modules/operations/providers/traces';
import { organizationModule } from './modules/organization';
import { schemaPolicyModule } from './modules/policy';
import {
  SCHEMA_POLICY_SERVICE_CONFIG,
  SchemaPolicyServiceConfig,
} from './modules/policy/providers/tokens';
import { projectModule } from './modules/project';
import { proposalsModule } from './modules/proposals';
import { SCHEMA_PROPOSALS_ENABLED } from './modules/proposals/providers/schema-proposals-enabled-token';
import { savedFiltersModule } from './modules/saved-filters';
import { schemaModule } from './modules/schema';
import { LegacySdlUrlSigner } from './modules/schema/lib/legacy-sdl-url';
import { ArtifactStorageWriter } from './modules/schema/providers/artifact-storage-writer';
import { provideSchemaModuleConfig, SchemaModuleConfig } from './modules/schema/providers/config';
import { LegacySdlReader } from './modules/schema/providers/legacy-sdl-reader';
import {
  SCHEMA_SERVICE_CONFIG,
  SchemaServiceConfig,
} from './modules/schema/providers/orchestrator/tokens';
import { SchemaDiffWorkerConfig } from './modules/schema/providers/schema-diff-scheduler';
import { SchemaExplorerCacheConfig } from './modules/schema/providers/schema-explorer-cache';
import { SdlObjectStore } from './modules/schema/providers/sdl-object-store';
import { SdlObjectWriteCache } from './modules/schema/providers/sdl-object-write-cache';
import { sharedModule } from './modules/shared';
import { DistributedCache } from './modules/shared/providers/distributed-cache';
import { HttpClient } from './modules/shared/providers/http-client';
import { IdTranslator } from './modules/shared/providers/id-translator';
import { Logger } from './modules/shared/providers/logger';
import { Mutex } from './modules/shared/providers/mutex';
import { PrometheusConfig } from './modules/shared/providers/prometheus-config';
import { HivePubSub, PUB_SUB_CONFIG } from './modules/shared/providers/pub-sub';
import { REDIS_INSTANCE, type Redis } from './modules/shared/providers/redis';
import { RedisRateLimiter } from './modules/shared/providers/redis-rate-limiter';
import { S3Config } from './modules/shared/providers/s3-config';
import { S3Writer } from './modules/shared/providers/s3-writer';
import { Storage } from './modules/shared/providers/storage';
import {
  ClientIPHeaderName,
  HiveConsoleReleaseVersion,
  RateLimitConfig,
  RequestBrokerConfig,
  WEB_APP_URL,
} from './modules/shared/providers/tokens';
import { supportModule } from './modules/support';
import { provideSupportConfig, SupportConfig } from './modules/support/providers/config';
import { targetModule } from './modules/target';
import { tokenModule } from './modules/token';

const modules = [
  sharedModule,
  authModule,
  organizationModule,
  projectModule,
  targetModule,
  schemaModule,
  operationsModule,
  tokenModule,
  labModule,
  integrationsModule,
  alertsModule,
  deliveriesModule,
  cdnModule,
  adminModule,
  commerceModule,
  oidcIntegrationsModule,
  schemaPolicyModule,
  collectionModule,
  savedFiltersModule,
  appDeploymentsModule,
  auditLogsModule,
  proposalsModule,
  supportModule,
  graphModule,
];

export function createRegistry({
  app,
  commerce,
  schemaService,
  schemaPolicyService,
  logger,
  storage,
  clickHouse,
  redis,
  githubApp,
  cdn,
  s3,
  s3Mirror,
  s3AuditLogs,
  encryptionSecret,
  schemaConfig,
  schemaDiffWorker,
  schemaExplorerCache,
  sdlUrl,
  supportConfig,
  oidcIntegrationConfig,
  pubSub,
  appDeploymentsEnabled,
  schemaProposalsEnabled,
  otelTracingEnabled,
  metricAlertRulesEnabled,
  auditLogApiConfig,
  prometheus,
  taskScheduler,
  release,
  clientIPHeaderName,
  requestBroker,
}: {
  logger: Logger;
  storage: Storage;
  clickHouse: ClickHouseConfig;
  redis: Redis;
  commerce: CommerceConfig;
  schemaService: SchemaServiceConfig;
  schemaPolicyService: SchemaPolicyServiceConfig;
  githubApp: GitHubApplicationConfig | null;
  cdn: CDNConfig | null;
  s3: {
    bucketName: string;
    endpoint: string;
    credentialProvider: S3CredentialProvider;
  };
  s3Mirror: {
    bucketName: string;
    endpoint: string;
    credentialProvider: S3CredentialProvider;
  } | null;
  s3AuditLogs: {
    bucketName: string;
    endpoint: string;
    credentialProvider: S3CredentialProvider;
  } | null;
  encryptionSecret: string;
  app: {
    baseUrl: string;
    rateLimit: null | {
      bypassKey: string | null;
    };
  } | null;
  schemaConfig: SchemaModuleConfig;
  schemaDiffWorker: SchemaDiffWorkerConfig['config'];
  schemaExplorerCache: SchemaExplorerCacheConfig['config'];
  sdlUrl: {
    /** The URL the legacy SDL endpoint is reachable at, see `LegacySdlUrlSigner`. */
    fallbackBaseUrl: string;
  };
  supportConfig: SupportConfig | null;
  oidcIntegrationConfig: OIDCIntegrationConfig;
  pubSub: HivePubSub;
  appDeploymentsEnabled: boolean;
  schemaProposalsEnabled: boolean;
  otelTracingEnabled: boolean;
  metricAlertRulesEnabled: boolean;
  auditLogApiConfig: AuditLogApiConfig;
  prometheus: null | Record<string, unknown>;
  taskScheduler: TaskScheduler;
  /** Hive release version, sent as the User-Agent of outbound webhook calls. */
  release: string;
  clientIPHeaderName: string | null;
  requestBroker: RequestBrokerConfig['config'];
}) {
  const s3Config = new S3Config([
    {
      client: new AwsClient({
        credentialProvider: s3.credentialProvider,
        service: 's3',
      }),
      bucket: s3.bucketName,
      endpoint: s3.endpoint,
    },
    ...(s3Mirror
      ? [
          {
            client: new AwsClient({
              credentialProvider: s3Mirror.credentialProvider,
              service: 's3',
            }),
            bucket: s3Mirror.bucketName,
            endpoint: s3Mirror.endpoint,
          },
        ]
      : []),
  ]);

  const auditLogS3Config = s3AuditLogs
    ? new AuditLogS3Config(
        new AwsClient({
          credentialProvider: s3AuditLogs.credentialProvider,
          service: 's3',
        }),
        s3AuditLogs.endpoint,
        s3AuditLogs.bucketName,
      )
    : new AuditLogS3Config(
        s3Config.destinations[0].client,
        s3Config.destinations[0].endpoint,
        s3Config.destinations[0].bucket,
      );

  const providers: Provider[] = [
    AuditLogRecorder,
    HttpClient,
    IdTranslator,
    Mutex,
    DistributedCache,
    RedisRateLimiter,
    ArtifactStorageWriter,
    SdlObjectStore,
    SdlObjectWriteCache,
    {
      provide: S3Writer,
      useValue: new S3Writer(s3Config),
    },
    {
      provide: AuditLogS3Config,
      useValue: auditLogS3Config,
    },
    {
      provide: Logger,
      useValue: logger,
      scope: Scope.Singleton,
    },
    {
      provide: Storage,
      useValue: storage,
      scope: Scope.Singleton,
    },
    {
      provide: CLICKHOUSE_CONFIG,
      useValue: clickHouse,
      scope: Scope.Singleton,
    },
    {
      provide: SCHEMA_SERVICE_CONFIG,
      useValue: schemaService,
      scope: Scope.Singleton,
    },
    {
      provide: SCHEMA_POLICY_SERVICE_CONFIG,
      useValue: schemaPolicyService,
      scope: Scope.Singleton,
    },
    {
      provide: REDIS_INSTANCE,
      useValue: redis,
      scope: Scope.Singleton,
    },
    {
      provide: GITHUB_APP_CONFIG,
      useValue: githubApp,
      scope: Scope.Singleton,
    },
    {
      provide: CDN_CONFIG,
      useValue: cdn,
      scope: Scope.Singleton,
    },
    {
      provide: S3Config,
      useValue: s3Config,
      scope: Scope.Singleton,
    },
    {
      provide: OIDCIntegrationConfig,
      useValue: oidcIntegrationConfig,
      scope: Scope.Singleton,
    },
    {
      provide: APP_DEPLOYMENTS_ENABLED,
      useValue: appDeploymentsEnabled,
      scope: Scope.Singleton,
    },
    {
      provide: SCHEMA_PROPOSALS_ENABLED,
      useValue: schemaProposalsEnabled,
      scope: Scope.Singleton,
    },
    {
      provide: OTEL_TRACING_ENABLED,
      useValue: otelTracingEnabled,
      scope: Scope.Singleton,
    },
    {
      provide: METRIC_ALERT_RULES_ENABLED,
      useValue: metricAlertRulesEnabled,
      scope: Scope.Singleton,
    },
    {
      provide: AuditLogApiConfig,
      useValue: auditLogApiConfig,
      scope: Scope.Singleton,
    },
    {
      provide: WEB_APP_URL,
      useValue: app?.baseUrl.replace(/\/$/, '') ?? 'http://localhost:3000',
      scope: Scope.Singleton,
    },
    {
      provide: HiveConsoleReleaseVersion,
      useValue: new HiveConsoleReleaseVersion(release),
    },
    {
      provide: ClientIPHeaderName,
      useValue: new ClientIPHeaderName(clientIPHeaderName),
      scope: Scope.Singleton,
    },
    {
      provide: RateLimitConfig,
      useValue: new RateLimitConfig(app?.rateLimit ?? null),
      scope: Scope.Singleton,
    },
    {
      provide: RequestBrokerConfig,
      useValue: new RequestBrokerConfig(requestBroker),
      scope: Scope.Singleton,
    },
    {
      provide: PostgresDatabasePool,
      scope: Scope.Singleton,
      useValue: storage.pool,
    },
    { provide: PUB_SUB_CONFIG, scope: Scope.Singleton, useValue: pubSub },
    {
      provide: Encryptor,
      scope: Scope.Singleton,
      useValue: new Encryptor(encryptionSecret),
    },
    {
      provide: LegacySdlUrlSigner,
      scope: Scope.Singleton,
      useValue: new LegacySdlUrlSigner(encryptionSecret, sdlUrl.fallbackBaseUrl),
    },
    LegacySdlReader,
    provideSchemaModuleConfig(schemaConfig),
    {
      provide: SchemaDiffWorkerConfig,
      useValue: new SchemaDiffWorkerConfig(schemaDiffWorker),
      scope: Scope.Singleton,
    },
    {
      provide: SchemaExplorerCacheConfig,
      useValue: new SchemaExplorerCacheConfig(schemaExplorerCache),
      scope: Scope.Singleton,
    },
    provideCommerceConfig(commerce),
    {
      provide: Session,
      useFactory(context: { session: Session }) {
        return context.session;
      },
      scope: Scope.Operation,
      deps: [CONTEXT],
    },
    {
      provide: PrometheusConfig,
      useFactory() {
        return new PrometheusConfig(!!prometheus);
      },
    },
    {
      provide: TaskScheduler,
      useValue: taskScheduler,
      scope: Scope.Singleton,
    },
  ];

  if (supportConfig) {
    providers.push(provideSupportConfig(supportConfig));
  }

  return createApplication({
    modules,
    providers,
  });
}
