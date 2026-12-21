import { BentoCache, bentostore } from 'bentocache';
import { memoryDriver } from 'bentocache/drivers/memory';
import { metrics } from '@hive/service-common';
import { cacheMetricsPlugin, entryAgeSerializer } from './bentocache-cache-metrics';

async function counterValue(name: string, labels: Record<string, string>) {
  const metric = await metrics.register.getSingleMetric(name)?.get();
  return metric?.values.find(value =>
    Object.entries(labels).every(([key, label]) => value.labels[key] === label),
  )?.value;
}

async function entryAgeSum(feature: string, result: string) {
  const metric = await metrics.register.getSingleMetric('hive_cache_entry_age_seconds')?.get();
  return metric?.values.find(
    value =>
      'metricName' in value &&
      value.metricName === 'hive_cache_entry_age_seconds_sum' &&
      value.labels.feature === feature &&
      value.labels.result === result,
  )?.value;
}

test('records misses, writes and hits of a BentoCache in the shared cache metrics', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const feature = 'test:bentocache-cache-metrics';
  const cache = new BentoCache({
    default: 'store',
    plugins: [cacheMetricsPlugin(feature, ['memory'], { entryAge: true })],
    serializer: entryAgeSerializer,
    grace: '1h',
    stores: { store: bentostore().useL1Layer(memoryDriver({ maxItems: 10 })) },
  });

  await expect(
    counterValue('hive_cache_requests_total', { feature, result: 'hit', layer: 'memory' }),
  ).resolves.toBe(0);
  await expect(entryAgeSum(feature, 'graced_hit')).resolves.toBe(0);

  await cache.getOrSet({ key: 'a', factory: () => ({ id: 1 }) });
  vi.advanceTimersByTime(10_000);
  await cache.getOrSet({ key: 'a', factory: () => ({ id: 1 }) });
  await cache.getOrSet({ key: 'a', factory: () => ({ id: 1 }) });

  expect(await counterValue('hive_cache_requests_total', { feature, result: 'miss' })).toBe(1);
  expect(await counterValue('hive_cache_writes_total', { feature })).toBe(1);
  expect(
    await counterValue('hive_cache_requests_total', { feature, result: 'hit', layer: 'memory' }),
  ).toBe(2);
  await expect(entryAgeSum(feature, 'hit')).resolves.toBe(20);

  await cache.expire({ key: 'a' });
  vi.advanceTimersByTime(5_000);
  await cache.getOrSet({ key: 'a', factory: () => ({ id: 1 }) });

  await expect(
    counterValue('hive_cache_requests_total', { feature, result: 'graced_hit', layer: '' }),
  ).resolves.toBe(1);
  await expect(entryAgeSum(feature, 'graced_hit')).resolves.toBe(15);
  vi.useRealTimers();
});
