import type { BentoCachePlugin } from 'bentocache/types';
import { createCacheMetrics } from '@hive/service-common';

/**
 * Records the hits, misses and writes of a BentoCache instance in the shared
 * `hive_cache_requests_total` and `hive_cache_writes_total` metrics.
 * `feature` should be the Redis key prefix of the cache's L2 layer.
 */
export function cacheMetricsPlugin(feature: string): BentoCachePlugin {
  const metrics = createCacheMetrics(feature);

  return {
    register(bentocache) {
      bentocache.on('cache:hit', event => {
        const layer = event.layer === 'l1' ? 'memory' : 'redis';
        if (event.graced) {
          metrics.gracedHit(layer);
        } else {
          metrics.hit(layer);
        }
      });
      bentocache.on('cache:miss', () => metrics.miss());
      bentocache.on('cache:written', () => metrics.write());
    },
  };
}
