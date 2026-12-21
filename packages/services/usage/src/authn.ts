import { AuthN } from '@hive/api/modules/auth/lib/authz';
import { OrganizationAccessTokenStrategy } from '@hive/api/modules/auth/lib/organization-access-token-strategy';
import { OrganizationAccessTokenValidationCache } from '@hive/api/modules/auth/providers/organization-access-token-validation-cache';
import { OrganizationAccessTokensCache } from '@hive/api/modules/organization/providers/organization-access-tokens-cache';
import { Logger } from '@hive/api/modules/shared/providers/logger';
import type { PostgresDatabasePool } from '@hive/postgres';
import type { Redis } from '@hive/service-common';

/**
 * Creates an authentication provider for organization access tokens.
 */
export function createAuthN(args: { pgPool: PostgresDatabasePool; redis: Redis }): AuthN {
  const organizationAccessTokensCache = new OrganizationAccessTokensCache(args.redis, args.pgPool);
  const organizationAccessTokenValidationCache = new OrganizationAccessTokenValidationCache();
  return new AuthN({
    strategies: [
      (logger: Logger) =>
        new OrganizationAccessTokenStrategy({
          logger,
          organizationAccessTokensCache,
          organizationAccessTokenValidationCache,
        }),
    ],
  });
}
