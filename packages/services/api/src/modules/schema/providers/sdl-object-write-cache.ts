import { BentoCache, bentostore } from 'bentocache';
import { memoryDriver } from 'bentocache/drivers/memory';
import { redisDriver } from 'bentocache/drivers/redis';
import { Inject, Injectable, Scope } from 'graphql-modules';
import { prometheusPlugin } from '@bentocache/plugin-prometheus';
import {
  PROMETHEUS_CACHE_KEY_GROUPS,
  PrometheusConfig,
} from '../../shared/providers/prometheus-config';
import { REDIS_INSTANCE, type Redis } from '../../shared/providers/redis';

/**
 * How long a successful write is remembered, so the same SDL is not written again in that time.
 * A write after it expires refreshes the object's last-modified time, so an SDL in use is touched at least
 * this often; the retention sweep's grace period for unreferenced objects must be much longer.
 */
const WRITTEN_TTL = '24h';

/**
 * Remembers which SDL objects every S3 destination accepted recently, shared by all replicas through Redis.
 * Entries are never deleted before they expire, so a replica's memory layer cannot be wrong about a
 * written object.
 */
@Injectable({
  scope: Scope.Singleton,
  global: true,
})
export class SdlObjectWriteCache {
  private cache: BentoCache<{ store: ReturnType<typeof bentostore> }>;

  constructor(@Inject(REDIS_INSTANCE) redis: Redis, prometheusConfig: PrometheusConfig) {
    this.cache = new BentoCache({
      default: 'sdlObjectWrites',
      // An unavailable Redis only means the object is written again.
      suppressL2Errors: true,
      plugins: prometheusConfig.isEnabled
        ? [
            prometheusPlugin({
              prefix: 'bentocache_sdlObjectWrites',
              keyGroups: PROMETHEUS_CACHE_KEY_GROUPS,
            }),
          ]
        : undefined,
      stores: {
        sdlObjectWrites: bentostore()
          .useL1Layer(
            memoryDriver({
              maxItems: 10_000,
              prefix: 'bentocache:sdlObjectWrites',
            }),
          )
          .useL2Layer(redisDriver({ connection: redis, prefix: 'bentocache:sdlObjectWrites' })),
      },
    });
  }

  /** Whether every destination accepted the object within the TTL. */
  wasWritten(objectKey: string): Promise<boolean> {
    return this.cache.has({ key: objectKey });
  }

  async markWritten(objectKey: string): Promise<void> {
    await this.cache.set({ key: objectKey, value: true, ttl: WRITTEN_TTL });
  }
}
