import { BentoCache, bentostore } from 'bentocache';
import { memoryDriver } from 'bentocache/drivers/memory';
import { metrics } from '@hive/service-common';
import { cacheMetricsPlugin } from './bentocache-cache-metrics';

async function counterValue(name: string, labels: Record<string, string>) {
  const metric = await metrics.register.getSingleMetric(name)?.get();
  return (
    metric?.values.find(value =>
      Object.entries(labels).every(([key, label]) => value.labels[key] === label),
    )?.value ?? 0
  );
}

test('records misses, writes and hits of a BentoCache in the shared cache metrics', async () => {
  const feature = 'test:bentocache-cache-metrics';
  const cache = new BentoCache({
    default: 'store',
    plugins: [cacheMetricsPlugin(feature)],
    stores: { store: bentostore().useL1Layer(memoryDriver({ maxItems: 10 })) },
  });

  await cache.getOrSet({ key: 'a', factory: () => 1 });
  await cache.getOrSet({ key: 'a', factory: () => 1 });
  await cache.getOrSet({ key: 'a', factory: () => 1 });

  expect(await counterValue('hive_cache_requests_total', { feature, result: 'miss' })).toBe(1);
  expect(await counterValue('hive_cache_writes_total', { feature })).toBe(1);
  expect(
    await counterValue('hive_cache_requests_total', { feature, result: 'hit', layer: 'memory' }),
  ).toBe(2);
});
