import promClient from 'prom-client';

const cacheRequests = new promClient.Counter({
  name: 'hive_cache_requests_total',
  help: 'Cache lookups per feature. feature is the Redis key prefix the cache writes under.',
  // result: hit, graced_hit (stale value served within its grace period) or miss.
  // layer: memory or redis for hits; empty for misses.
  labelNames: ['feature', 'result', 'layer'],
});

const cacheWrites = new promClient.Counter({
  name: 'hive_cache_writes_total',
  help: 'Cache entries written per feature. feature is the Redis key prefix the cache writes under.',
  labelNames: ['feature'],
});

export type CacheLayer = 'memory' | 'redis';

export type CacheMetrics = {
  hit(layer: CacheLayer): void;
  gracedHit(layer: CacheLayer): void;
  miss(): void;
  write(): void;
};

/**
 * Records hits, misses and writes of one cache.
 * `feature` should be the Redis key prefix of the cache, so these metrics line up with a scan of
 * the keyspace grouped by prefix.
 */
export function createCacheMetrics(feature: string): CacheMetrics {
  return {
    hit(layer) {
      cacheRequests.inc({ feature, result: 'hit', layer });
    },
    gracedHit(layer) {
      cacheRequests.inc({ feature, result: 'graced_hit', layer });
    },
    miss() {
      cacheRequests.inc({ feature, result: 'miss', layer: '' });
    },
    write() {
      cacheWrites.inc({ feature });
    },
  };
}
