// Kept free of imports: the main process uses it, and must not load the composition libraries.

/**
 * What a composition fails with when its worker exceeds a memory limit: the JS heap
 * (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`) or the process memory
 * (`COMPOSITION_WORKER_MAX_RSS_MB`).
 */
export const WORKER_OUT_OF_MEMORY_ERROR_CODE = 'ERR_WORKER_OUT_OF_MEMORY';

/** Whether `error` is a composition that exceeded one of the worker's memory limits. */
export function isMemoryLimitError(
  error: unknown,
): error is Error & { code: typeof WORKER_OUT_OF_MEMORY_ERROR_CODE } {
  return (
    error instanceof Error && 'code' in error && error.code === WORKER_OUT_OF_MEMORY_ERROR_CODE
  );
}
