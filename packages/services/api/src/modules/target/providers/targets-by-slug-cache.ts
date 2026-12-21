import { BentoCache, bentostore } from 'bentocache';
import { memoryDriver } from 'bentocache/drivers/memory';
import { redisDriver } from 'bentocache/drivers/redis';
import { Inject, Injectable, Scope } from 'graphql-modules';
import { cacheMetricsPlugin, entryAgeSerializer } from '../../shared/lib/bentocache-cache-metrics';
import { REDIS_INSTANCE, type Redis } from '../../shared/providers/redis';
import { TargetStore } from './target-store';

/**
 * Cache for performant Target lookups.
 */
@Injectable({
  scope: Scope.Singleton,
  global: true,
})
export class TargetsBySlugCache {
  private cache: BentoCache<{ store: ReturnType<typeof bentostore> }>;

  constructor(
    @Inject(REDIS_INSTANCE) redis: Redis,
    private targetStore: TargetStore,
  ) {
    this.cache = new BentoCache({
      default: 'targetsBySlug',
      plugins: [
        cacheMetricsPlugin('bentocache:targetsBySlug', ['memory', 'redis'], { entryAge: true }),
      ],
      serializer: entryAgeSerializer,
      stores: {
        targetsBySlug: bentostore()
          .useL1Layer(
            memoryDriver({
              maxItems: 10_000,
              prefix: 'bentocache:targetsBySlug',
            }),
          )
          .useL2Layer(redisDriver({ connection: redis, prefix: 'bentocache:targetsBySlug' })),
      },
    });
  }

  get(selector: { organizationSlug: string; projectSlug: string; targetSlug: string }) {
    return this.cache.getOrSet({
      key: `${selector.organizationSlug}/${selector.projectSlug}/${selector.targetSlug}`,
      factory: () => this.targetStore.getTargetBySlugPath(selector),
      ttl: '5min',
      grace: '24h',
    });
  }
}
