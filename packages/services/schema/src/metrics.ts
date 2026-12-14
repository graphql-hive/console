import { metrics } from '@hive/service-common';

export const composeAndValidateCounter = new metrics.Counter({
  name: 'schema_compose_and_validate_total',
  help: 'Number of calls to compose and validate schemas',
  labelNames: ['type'],
});

export const schemaCompositionCounter = new metrics.Counter({
  name: 'schema_composition_total',
  help: 'Number of schema compositions',
  labelNames: ['cache' /* hit or miss */, 'type' /* success, failure or timeout */],
});

const msBuckets = [50, 300, 2_000, 5_000, 10_000, 20_000, 45_000];

/**
 * How a composition ran: the project type, and for federation the composer.
 * `unknown` is a federation composition that failed before choosing a composer.
 */
export type CompositionKind = 'native' | 'v1' | 'external' | 'unknown' | 'single' | 'stitching';

export const compositionTotalDurationMS = new metrics.Histogram({
  name: 'composition_total_duration_ms',
  help: 'Total time of processing a composition (includes time in queue + actual processing time)',
  labelNames: ['composition' /* CompositionKind */],
  buckets: msBuckets,
});

/**
 * Fine-grained around the 5-500 ms range, where native (Rust) compositions of real graphs land,
 * while still covering the slower JavaScript and external compositions up to the composition timeout.
 */
const compositionMsBuckets = [
  1, 2.5, 5, 10, 15, 25, 50, 75, 100, 150, 250, 500, 1_000, 2_500, 5_000, 10_000, 30_000, 60_000,
];

/**
 * Fine buckets from 1 ms: nearly every wait is a few ms, and with coarse buckets a P95 would be
 * interpolated across the whole first bucket (e.g. ~47 ms for waits of 0-1 ms in a 0-50 ms bucket).
 */
export const compositionQueueDurationMS = new metrics.Histogram({
  name: 'composition_queue_duration_ms',
  help: 'Time spent in queue before being processed.',
  buckets: compositionMsBuckets,
});

/**
 * The longest time a composition waited for a worker since the last scrape, in ms.
 * `max_over_time()` of it is the exact worst wait in a time range, which a quantile of
 * `composition_queue_duration_ms` hides when only a few compositions wait.
 * Recorded when a composition leaves the queue. Reset on every scrape: as it has no labels, a scrape
 * without compositions since the last one reports 0.
 */
export const compositionQueueWaitPeakMS = createPeakGauge<never>({
  name: 'composition_queue_wait_peak_ms',
  help: 'Longest time a composition waited for a worker since the last scrape, in ms',
  labelNames: [],
});

/**
 * A counter that adds up a level (such as the number of queued compositions) over time, in
 * "level × seconds". Its `rate()` is the average level over the rate window, including what
 * happens between two scrapes, and while a composition is still waiting or running.
 * The time since the last change is added on every scrape, so a level that holds still is counted.
 */
function createLevelCounter(config: { name: string; help: string }) {
  let level = 0;
  let since = performance.now();

  const flush = () => {
    const now = performance.now();
    if (level > 0) {
      counter.inc((level * (now - since)) / 1000);
    }
    since = now;
  };

  const counter = new metrics.Counter({
    ...config,
    collect: flush,
  });

  return {
    inc() {
      flush();
      level++;
    },
    dec() {
      flush();
      level = Math.max(0, level - 1);
    },
  };
}

/** `rate()` is the average number of compositions waiting for a worker of the pod. */
export const compositionQueuedLevel = createLevelCounter({
  name: 'composition_queued_seconds_total',
  help: 'Compositions waiting for a worker, added up over time (rate() is the average number waiting)',
});

/** `rate()` is the average number of busy workers of the pod, out of `composition_workers`. */
export const compositionWorkersBusyLevel = createLevelCounter({
  name: 'composition_workers_busy_seconds_total',
  help: 'Workers running a composition, added up over time (rate() is the average number busy)',
});

export const compositionWorkersGauge = new metrics.Gauge({
  name: 'composition_workers',
  help: 'Number of composition workers of the pod (COMPOSITION_WORKER_COUNT)',
});

export const compositionWorkerDurationMS = new metrics.Histogram({
  name: 'composition_worker_duration_ms',
  help: 'Time of running composition in worker',
  labelNames: ['type' /* single, federation or stitching */, 'composition' /* CompositionKind */],
  buckets: msBuckets,
});

export const compositionFederationDurationMS = new metrics.Histogram({
  name: 'composition_federation_duration_ms',
  help: 'Time spent composing a federated supergraph and its contracts (excludes SDL parsing, metadata extraction and worker overhead)',
  labelNames: ['path' /* native, v1 or external */, 'contracts' /* true or false */],
  buckets: compositionMsBuckets,
});

/**
 * A composition whose worker memory peaks at or above this share of its limit is close to failing:
 * the JS heap (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`, with ERR_WORKER_OUT_OF_MEMORY) or
 * the WebAssembly memory of native composition (`COMPOSITION_WORKER_MAX_WASM_MEMORY_MB`, with
 * ERR_WASM_MEMORY_LIMIT).
 */
export const COMPOSITION_MEMORY_NEAR_LIMIT_RATIO = 0.8;

export const compositionWorkerMemoryPeakRatio = new metrics.Histogram({
  name: 'composition_worker_memory_peak_ratio',
  help: "Peak memory of a composition worker while composing, relative to the worker's limit for that memory",
  labelNames: ['type' /* single, federation or stitching */, 'memory' /* heap or wasm */],
  buckets: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
});

/**
 * The largest worker memory peak of any composition since the last scrape, in bytes.
 * `max_over_time()` of it is the exact peak in a time range, which the bucketed
 * `composition_worker_memory_peak_ratio` can only give to the nearest 10%.
 * Reset on every scrape: a label set without compositions since the last scrape has no sample.
 */
export const compositionWorkerMemoryPeakBytes = createPeakGauge<'memory' | 'composition'>({
  name: 'composition_worker_memory_peak_bytes',
  help: 'Largest worker memory peak of a composition since the last scrape, in bytes',
  labelNames: ['memory' /* heap or wasm */, 'composition' /* CompositionKind */],
});

function createPeakGauge<TLabel extends string>(config: {
  name: string;
  help: string;
  labelNames: TLabel[];
}) {
  const peaks = new Map<string, { labels: Record<TLabel, string>; value: number }>();

  const gauge = new metrics.Gauge<TLabel>({
    ...config,
    collect() {
      gauge.reset();
      for (const { labels, value } of peaks.values()) {
        gauge.set(labels, value);
      }
      peaks.clear();
    },
  });

  return {
    observe(labels: Record<TLabel, string>, value: number) {
      const key = config.labelNames.map(name => labels[name]).join('\0');
      const current = peaks.get(key);
      if (!current || value > current.value) {
        peaks.set(key, { labels, value });
      }
    },
  };
}

export const compositionWorkerMemoryNearLimitCounter = new metrics.Counter({
  name: 'composition_worker_memory_near_limit_total',
  help: `Number of compositions whose worker memory peaked at or above ${COMPOSITION_MEMORY_NEAR_LIMIT_RATIO * 100}% of the worker's limit for that memory`,
  labelNames: ['type' /* single, federation or stitching */, 'memory' /* heap or wasm */],
});

export const compositionWorkerOutOfMemoryCounter = new metrics.Counter({
  name: 'composition_worker_out_of_memory_total',
  help: 'Number of compositions that failed because their worker exceeded its heap limit (heap, ERR_WORKER_OUT_OF_MEMORY) or its WebAssembly memory limit (wasm, ERR_WASM_MEMORY_LIMIT)',
  labelNames: ['type' /* single, federation or stitching */, 'memory' /* heap or wasm */],
});

export const compositionCacheValueSizeBytes = new metrics.Histogram({
  name: 'composition_cache_value_size_bytes',
  help: 'The size of the cache entries.',
  buckets: [200, 500, 1_000, 2_000, 3_000, 4_000, 5_000, 7_000, 10_000, 15_000, 20_000, 30_000],
});
