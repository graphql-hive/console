import type { BentoCachePlugin, CacheSerializer } from 'bentocache/types';
import { createCacheMetrics, type CacheLayer } from '@hive/service-common';

const createdAtByValue = new WeakMap<object, number>();

/**
 * BentoCache does not pass an entry's creation time to its hit event, so this serializer notes it
 * for each entry read from a driver, keyed by the value the hit event then carries.
 * Only object values are tracked.
 */
export const entryAgeSerializer: CacheSerializer = {
  serialize: value => JSON.stringify(value),
  deserialize(raw) {
    const entry = JSON.parse(raw);
    if (typeof entry?.createdAt === 'number' && entry.value && typeof entry.value === 'object') {
      createdAtByValue.set(entry.value, entry.createdAt);
    }
    return entry;
  },
};

function entryAgeSeconds(value: unknown) {
  const createdAt = value && typeof value === 'object' ? createdAtByValue.get(value) : undefined;
  return createdAt === undefined ? undefined : (Date.now() - createdAt) / 1000;
}

/**
 * Records the hits, misses and writes of a BentoCache instance in the shared
 * `hive_cache_requests_total` and `hive_cache_writes_total` metrics.
 * `feature` should be the Redis key prefix of the cache's L2 layer.
 * Entry ages are recorded when `entryAge` is set and the BentoCache uses `entryAgeSerializer`.
 */
export function cacheMetricsPlugin(
  feature: string,
  layers: CacheLayer[],
  options: { entryAge?: boolean } = {},
): BentoCachePlugin {
  const metrics = createCacheMetrics(feature, layers, options);

  return {
    register(bentocache) {
      bentocache.on('cache:hit', event => {
        const ageSeconds = entryAgeSeconds(event.value);
        if (event.graced) {
          metrics.gracedHit(ageSeconds);
        } else {
          metrics.hit(event.layer === 'l1' ? 'memory' : 'redis', ageSeconds);
        }
      });
      bentocache.on('cache:miss', () => metrics.miss());
      bentocache.on('cache:written', () => metrics.write());
    },
  };
}
