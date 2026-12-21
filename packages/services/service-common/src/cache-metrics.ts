import promClient from 'prom-client';

const cacheRequests = new promClient.Counter({
  name: 'hive_cache_requests_total',
  help: 'Cache lookups per feature. feature is the Redis key prefix the cache writes under.',
  // result: hit, graced_hit (stale value served within its grace period) or miss.
  // layer: memory or redis for hits; empty for graced hits and misses.
  labelNames: ['feature', 'result', 'layer'],
});

const cacheWrites = new promClient.Counter({
  name: 'hive_cache_writes_total',
  help: 'Cache entries written per feature. feature is the Redis key prefix the cache writes under.',
  labelNames: ['feature'],
});

const cacheEntryAge = new promClient.Histogram({
  name: 'hive_cache_entry_age_seconds',
  help: 'Time since a cache entry was written, observed each time it is read. result: hit or graced_hit.',
  labelNames: ['feature', 'result'],
  buckets: [1, 5, 15, 30, 60, 120, 300, 360, 600, 1_800, 3_600, 10_800, 21_600, 43_200, 86_400],
});

export type CacheLayer = 'memory' | 'redis';

export type CacheMetrics = {
  hit(layer: CacheLayer, ageSeconds?: number): void;
  gracedHit(ageSeconds?: number): void;
  miss(): void;
  write(): void;
};

/**
 * Records hits, misses and writes of one cache.
 * `feature` should be the Redis key prefix of the cache, so these metrics line up with a scan of
 * the keyspace grouped by prefix.
 * `layers` are the layers the cache has, and `entryAge` says that it passes an age with its hits.
 * Every series the cache can emit is created at zero.
 */
export function createCacheMetrics(
  feature: string,
  layers: CacheLayer[],
  options: { entryAge?: boolean } = {},
): CacheMetrics {
  for (const layer of layers) {
    cacheRequests.inc({ feature, result: 'hit', layer }, 0);
  }
  cacheRequests.inc({ feature, result: 'graced_hit', layer: '' }, 0);
  cacheRequests.inc({ feature, result: 'miss', layer: '' }, 0);
  cacheWrites.inc({ feature }, 0);
  if (options.entryAge) {
    cacheEntryAge.zero({ feature, result: 'hit' });
    cacheEntryAge.zero({ feature, result: 'graced_hit' });
  }

  return {
    hit(layer, ageSeconds) {
      cacheRequests.inc({ feature, result: 'hit', layer });
      if (ageSeconds !== undefined) {
        cacheEntryAge.observe({ feature, result: 'hit' }, ageSeconds);
      }
    },
    gracedHit(ageSeconds) {
      cacheRequests.inc({ feature, result: 'graced_hit', layer: '' });
      if (ageSeconds !== undefined) {
        cacheEntryAge.observe({ feature, result: 'graced_hit' }, ageSeconds);
      }
    },
    miss() {
      cacheRequests.inc({ feature, result: 'miss', layer: '' });
    },
    write() {
      cacheWrites.inc({ feature });
    },
  };
}
