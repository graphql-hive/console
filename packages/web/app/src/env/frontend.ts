import zod from 'zod';
import type { AllowedEnvironmentVariables } from './frontend-public-variables';
import { getAllEnv } from './read';

type RestrictKeys<T, K> = {
  [P in keyof T]: P extends K ? T[P] : never;
};

// Makes sure the list of available environment variables (ALLOWED_ENVIRONMENT_VARIABLES in 'frontend-public-variables.ts') is in sync with the zod schema.
// If you add/remove an environment variable, make sure to modify it there as well
// Example: If `NODE_ENV` is not one of the allowed values, TypeScript will detect a type error.
//
// {
//   NOT_FOUND: zod.string(),
//   ^ Type 'ZodString' is not assignable to type 'never'.
//   NODE_ENV: zod.string(),
// }
//
function protectedObject<
  T extends {
    [K in keyof T]: zod.ZodType;
  },
>(shape: RestrictKeys<T, AllowedEnvironmentVariables>) {
  return zod.object(shape);
}

// treat an empty string `''` as `undefined`
const emptyString = <T extends zod.ZodType>(input: T) => {
  return zod.preprocess((value: unknown) => {
    if (value === '') return undefined;
    return value;
  }, input);
};

const enabledOrDisabled = emptyString(zod.union([zod.literal('1'), zod.literal('0')]).optional());

// todo: reuse backend schema

const BaseSchema = protectedObject({
  NODE_ENV: zod.string().default('development'),
  ENVIRONMENT: zod.string(),
  APP_BASE_URL: zod.url(),
  GRAPHQL_PUBLIC_ENDPOINT: zod.url(),
  GRAPHQL_PUBLIC_SUBSCRIPTION_ENDPOINT: zod.url(),
  GRAPHQL_PUBLIC_ORIGIN: zod.url(),
  DOCS_URL: emptyString(zod.url().optional()),
  STRIPE_PUBLIC_KEY: emptyString(zod.string().optional()),
  RELEASE: emptyString(zod.string().optional()),
  AUTH_REQUIRE_EMAIL_VERIFICATION: emptyString(
    zod.union([zod.literal('1'), zod.literal('0')]).optional(),
  ),
  AUTH_EMAIL_PASSWORD_REGISTRATION: enabledOrDisabled,
  GRAPHQL_PERSISTED_OPERATIONS: emptyString(
    zod.union([zod.literal('1'), zod.literal('0')]).optional(),
  ),
  ZENDESK_SUPPORT: enabledOrDisabled,
});

const IntegrationSlackSchema = protectedObject({
  INTEGRATION_SLACK: enabledOrDisabled,
});

const AuthGitHubConfigSchema = protectedObject({
  AUTH_GITHUB: enabledOrDisabled,
});

const AuthGoogleConfigSchema = protectedObject({
  AUTH_GOOGLE: enabledOrDisabled,
});

const AuthOktaConfigSchema = protectedObject({
  AUTH_OKTA: enabledOrDisabled,
  AUTH_OKTA_HIDDEN: enabledOrDisabled,
});

const AuthOktaMultiTenantSchema = protectedObject({
  AUTH_ORGANIZATION_OIDC: enabledOrDisabled,
});

const SentryConfigSchema = zod.union([
  protectedObject({
    SENTRY: zod.literal('0').optional(),
  }),
  protectedObject({
    SENTRY: zod.literal('1'),
    SENTRY_DSN: zod.string(),
  }),
]);

const MigrationsSchema = protectedObject({
  MEMBER_ROLES_DEADLINE: emptyString(zod.coerce.date().optional()),
});

const envValues = getAllEnv();

function buildConfig() {
  const configs = {
    base: BaseSchema.safeParse(envValues),
    integrationSlack: IntegrationSlackSchema.safeParse(envValues),
    sentry: SentryConfigSchema.safeParse(envValues),
    authGithub: AuthGitHubConfigSchema.safeParse(envValues),
    authGoogle: AuthGoogleConfigSchema.safeParse(envValues),
    authOkta: AuthOktaConfigSchema.safeParse(envValues),
    authOktaMultiTenant: AuthOktaMultiTenantSchema.safeParse(envValues),
    migrations: MigrationsSchema.safeParse(envValues),
  };

  const environmentErrors: Array<string> = [];

  for (const config of Object.values(configs)) {
    if (config.success === false) {
      environmentErrors.push(zod.prettifyError(config.error));
    }
  }

  if (environmentErrors.length) {
    const fullError = environmentErrors.join('\n');
    console.error('❌ Invalid (frontend) environment variables:', fullError);
    throw new Error('Invalid environment variables.');
  }

  function extractConfig<Output>(config: zod.ZodSafeParseResult<Output>): Output {
    if (!config.success) {
      throw new Error('Something went wrong.');
    }
    return config.data;
  }

  const base = extractConfig(configs.base);
  const integrationSlack = extractConfig(configs.integrationSlack);
  const sentry = extractConfig(configs.sentry);
  const authGithub = extractConfig(configs.authGithub);
  const authGoogle = extractConfig(configs.authGoogle);
  const authOkta = extractConfig(configs.authOkta);
  const authOktaMultiTenant = extractConfig(configs.authOktaMultiTenant);
  const migrations = extractConfig(configs.migrations);

  return {
    appBaseUrl: base.APP_BASE_URL.replace(/\/$/, ''),
    graphqlPublicEndpoint: base.GRAPHQL_PUBLIC_ENDPOINT,
    graphqlPublicSubscriptionEndpoint: base.GRAPHQL_PUBLIC_SUBSCRIPTION_ENDPOINT,
    graphqlPublicOrigin: base.GRAPHQL_PUBLIC_ORIGIN,
    docsUrl: base.DOCS_URL,
    stripePublicKey: base.STRIPE_PUBLIC_KEY ?? null,
    auth: {
      github: authGithub.AUTH_GITHUB === '1',
      google: authGoogle.AUTH_GOOGLE === '1',
      okta: authOkta.AUTH_OKTA === '1' ? { hidden: authOkta.AUTH_OKTA_HIDDEN === '1' } : null,
      requireEmailVerification: base.AUTH_REQUIRE_EMAIL_VERIFICATION === '1',
      emailPasswordRegistration: base.AUTH_EMAIL_PASSWORD_REGISTRATION !== '0',
      oidc: authOktaMultiTenant.AUTH_ORGANIZATION_OIDC === '1',
    },
    integrations: {
      slack: integrationSlack.INTEGRATION_SLACK === '1',
    },
    sentry: sentry.SENTRY === '1' ? { dsn: sentry.SENTRY_DSN } : null,
    release: base.RELEASE ?? 'local',
    environment: base.ENVIRONMENT,
    nodeEnv: base.NODE_ENV,
    graphql: {
      persistedOperationsPrefix:
        base.GRAPHQL_PERSISTED_OPERATIONS === '1' ? `hive-app~${base.RELEASE}~` : null,
    },
    zendeskSupport: base.ZENDESK_SUPPORT === '1',
    migrations: {
      member_roles_deadline: migrations.MEMBER_ROLES_DEADLINE ?? null,
    },
  } as const;
}

export const env = buildConfig();
