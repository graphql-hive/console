import { fileURLToPath } from 'node:url';
import type { Logger } from '../../api/src/modules/shared/providers/logger';
import { CompositionScheduler } from '../src/composition-scheduler';

const stubWorkerPath = fileURLToPath(
  new URL('./fixtures/composition-worker-stub.mjs', import.meta.url),
);

function createLogger(): Logger {
  const logger = {
    child: () => logger,
    trace: vi.fn(),
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    fatal: vi.fn(),
  };
  return logger as unknown as Logger;
}

let scheduler: CompositionScheduler;

function createScheduler(workerCount = 1, maxWasmMemoryMb = 256) {
  scheduler = new CompositionScheduler(
    createLogger(),
    { count: workerCount, maxOldGenerationSizeMb: 64, maxWasmMemoryMb },
    stubWorkerPath,
  );
}

/** The stub worker interprets the first schema's `raw` field as a command. */
function run(
  command: string,
  abortSignal: AbortSignal = new AbortController().signal,
  type: 'single' | 'federation' = 'single',
) {
  const schemas = [{ raw: command, source: 'stub', url: null }];
  return scheduler.process({
    data:
      type === 'federation'
        ? { type, args: { schemas, external: null, native: true, contracts: undefined } }
        : { type, args: { schemas } },
    requestId: 'request',
    abortSignal,
  });
}

afterEach(async () => {
  await scheduler.close();
});

test('recovers after a handled worker error', async ({ expect }) => {
  createScheduler();
  await expect(run('error')).rejects.toThrow('stub error');
  // Before the fix the slot kept a terminated worker and this task hung until the timeout.
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('recreates the worker when the thread exits', async ({ expect }) => {
  createScheduler();
  await expect(run('exit')).rejects.toThrow(/exited/);
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('recreates the worker on an uncaught exception', async ({ expect }) => {
  createScheduler();
  await expect(run('crash')).rejects.toThrow('stub crash');
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('abort mid-task recreates the worker and the next task succeeds', async ({ expect }) => {
  createScheduler();
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 50);
  await expect(run('hang', controller.signal)).rejects.toThrow('Task aborted');
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('queue keeps flowing under load', async ({ expect }) => {
  createScheduler(2);
  await expect(
    Promise.all(Array.from({ length: 6 }, () => run('sleep:20'))),
  ).resolves.toMatchObject(Array.from({ length: 6 }, () => ({ result: { sdl: 'ok' } })));
});

const MB = 1024 * 1024;

/** The thread id of the worker that runs the next task. */
async function workerThreadId() {
  return (await run('thread-id')).result.sdl;
}

test('abort terminates a worker that never returns to its event loop', async ({ expect }) => {
  createScheduler();
  const stuck = await workerThreadId();
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 50);
  await expect(run('busy', controller.signal)).rejects.toThrow('Task aborted');
  expect(await workerThreadId()).not.toBe(stuck);
});

test('a worker above its heap limit fails the task with ERR_WORKER_OUT_OF_MEMORY', async ({
  expect,
}) => {
  createScheduler();
  await expect(run('heap-oom')).rejects.toMatchObject({ code: 'ERR_WORKER_OUT_OF_MEMORY' });
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('a composition above the WebAssembly memory limit fails with ERR_WASM_MEMORY_LIMIT and replaces the worker', async ({
  expect,
}) => {
  createScheduler();
  const before = await workerThreadId();
  await expect(run('wasm-oom', undefined, 'federation')).rejects.toMatchObject({
    code: 'ERR_WASM_MEMORY_LIMIT',
  });
  expect(await workerThreadId()).not.toBe(before);
});

test('replaces a worker whose WebAssembly instance trapped', async ({ expect }) => {
  createScheduler();
  const before = await workerThreadId();
  await expect(run('wasm-trap', undefined, 'federation')).resolves.toMatchObject({
    result: { sdl: 'ok' },
  });
  expect(await workerThreadId()).not.toBe(before);
});

test('reports the larger of the heap and WebAssembly memory peaks', async ({ expect }) => {
  createScheduler();
  // 51.2 MB of a 256 MB WebAssembly memory limit; the stub's heap peak is not reported.
  await expect(run(`wasm:${51.2 * MB}`, undefined, 'federation')).resolves.toMatchObject({
    memoryPeakRatio: 0.2,
  });
});

test('replaces a worker whose WebAssembly memory grew above half of its limit', async ({
  expect,
}) => {
  createScheduler();
  const first = await workerThreadId();
  await run(`wasm:${64 * MB}`, undefined, 'federation');
  expect(await workerThreadId()).toBe(first);
  await run(`wasm:${129 * MB}`, undefined, 'federation');
  expect(await workerThreadId()).not.toBe(first);
});
