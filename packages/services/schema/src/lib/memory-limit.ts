// Kept free of imports: the main thread uses it, and must not load the composition libraries.

/**
 * What a composition fails with when its worker thread exceeds its JS heap limit
 * (`COMPOSITION_WORKER_MAX_OLD_GENERATION_SIZE_MB`). Node.js terminates the thread.
 */
export const WORKER_OUT_OF_MEMORY_ERROR_CODE = 'ERR_WORKER_OUT_OF_MEMORY';

/**
 * What a native composition fails with when it exceeds the WebAssembly memory limit of its worker
 * (`COMPOSITION_WORKER_MAX_WASM_MEMORY_MB`). Thrown by `@graphql-hive/federation-composition-wasm`.
 */
export const WASM_MEMORY_LIMIT_ERROR_CODE = 'ERR_WASM_MEMORY_LIMIT';

export type MemoryLimitErrorCode =
  | typeof WORKER_OUT_OF_MEMORY_ERROR_CODE
  | typeof WASM_MEMORY_LIMIT_ERROR_CODE;

/** Whether `error` is a composition that exceeded one of the worker's memory limits. */
export function isMemoryLimitError(
  error: unknown,
): error is Error & { code: MemoryLimitErrorCode } {
  return (
    error instanceof Error &&
    'code' in error &&
    (error.code === WORKER_OUT_OF_MEMORY_ERROR_CODE || error.code === WASM_MEMORY_LIMIT_ERROR_CODE)
  );
}
