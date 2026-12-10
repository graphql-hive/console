import { GCProfiler, getHeapStatistics } from 'node:v8';

/**
 * Starts measuring the peak used JS heap of the current thread (V8 isolate), and returns a
 * function that stops measuring and returns the peak in bytes.
 *
 * Compositions are mostly synchronous, so a timer cannot sample the heap while one runs. V8's GC
 * profiler records the heap before and after every GC from within V8, and V8 collects when the
 * heap is fullest, so the largest heap seen around a GC is the peak. Its overhead is not
 * measurable on a composition.
 */
export function measureHeapPeak(): () => number {
  const profiler = new GCProfiler();
  profiler.start();

  return function stop() {
    const { statistics } = profiler.stop();
    let peak = getHeapStatistics().used_heap_size;
    for (const gc of statistics) {
      peak = Math.max(
        peak,
        gc.beforeGC.heapStatistics.usedHeapSize,
        gc.afterGC.heapStatistics.usedHeapSize,
      );
    }
    return peak;
  };
}
