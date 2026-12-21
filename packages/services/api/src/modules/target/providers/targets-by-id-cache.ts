import { BentoCache, bentostore } from 'bentocache';
import { memoryDriver } from 'bentocache/drivers/memory';
import { redisDriver } from 'bentocache/drivers/redis';
import { Inject, Injectable, Scope } from 'graphql-modules';
import type { Target } from '../../../shared/entities';
import { isUUID } from '../../../shared/is-uuid';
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
export class TargetsByIdCache {
  private cache: BentoCache<{ store: ReturnType<typeof bentostore> }>;

  constructor(
    @Inject(REDIS_INSTANCE) redis: Redis,
    private targetStore: TargetStore,
  ) {
    this.cache = new BentoCache({
      default: 'targetsById',
      plugins: [
        cacheMetricsPlugin('bentocache:targetsById', ['memory', 'redis'], { entryAge: true }),
      ],
      serializer: entryAgeSerializer,
      stores: {
        targetsById: bentostore()
          .useL1Layer(
            memoryDriver({
              maxItems: 10_000,
              prefix: 'bentocache:targetsById',
            }),
          )
          .useL2Layer(redisDriver({ connection: redis, prefix: 'bentocache:targetsById' })),
      },
    });
  }

  get(id: string) {
    if (isUUID(id) === false) {
      return null;
    }

    return this.cache.getOrSet({
      key: id,
      factory: () => this.targetStore.getTargetById(id),
      ttl: '5min',
      grace: '24h',
    });
  }

  purge(token: Target) {
    return this.cache.delete({
      key: token.id,
    });
  }
}
