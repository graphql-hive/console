import { BentoCache, bentostore } from 'bentocache';
import { memoryDriver } from 'bentocache/drivers/memory';
import { Injectable, Scope } from 'graphql-modules';
import { cacheMetricsPlugin } from '../../shared/lib/bentocache-cache-metrics';

/**
 * Cache for performant OrganizationAccessToken lookups.
 */
@Injectable({
  scope: Scope.Singleton,
  global: true,
})
export class OrganizationAccessTokenValidationCache {
  private cache: BentoCache<{ store: ReturnType<typeof bentostore> }>;

  constructor() {
    this.cache = new BentoCache({
      default: 'organizationAccessTokenValidation',
      plugins: [cacheMetricsPlugin('bentocache:organization-access-token-validation', ['memory'])],
      stores: {
        organizationAccessTokenValidation: bentostore().useL1Layer(
          memoryDriver({
            maxItems: 10_000,
            prefix: 'bentocache:organization-access-token-validation',
          }),
        ),
      },
    });
  }

  getOrSetForever: typeof this.cache.getOrSetForever = (...args) =>
    this.cache.getOrSetForever(...args);
}
