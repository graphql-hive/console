import { fileURLToPath } from 'node:url';
import type { Logger } from '../../api/src/modules/shared/providers/logger';
import { CompositionScheduler } from '../src/composition-scheduler';

/** Worker processes alive right now, and the most alive at once. */
const processes = vi.hoisted(() => ({ alive: 0, maxAlive: 0 }));

vi.mock('node:child_process', async importOriginal => {
  const original = await importOriginal<typeof import('node:child_process')>();
  return {
    ...original,
    fork: (...args: Parameters<typeof original.fork>) => {
      const child = original.fork(...args);
      processes.alive++;
      processes.maxAlive = Math.max(processes.maxAlive, processes.alive);
      child.once('exit', () => processes.alive--);
      return child;
    },
  };
});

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

function createScheduler(workerCount = 1, maxRssMb = 256) {
  scheduler = new CompositionScheduler(
    createLogger(),
    { count: workerCount, maxOldGenerationSizeMb: 64, maxRssMb, rssPollIntervalMs: 20 },
    stubWorkerPath,
  );
}

/** The stub worker interprets the first schema's `raw` field as a command. */
function run(command: string, abortSignal: AbortSignal = new AbortController().signal) {
  return scheduler.process({
    data: { type: 'single', args: { schemas: [{ raw: command, source: 'stub' }] } },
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

test('recreates the worker when the process exits', async ({ expect }) => {
  createScheduler();
  await expect(run('exit')).rejects.toThrow(/exited/);
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('recreates the worker on an uncaught exception', async ({ expect }) => {
  createScheduler();
  await expect(run('crash')).rejects.toThrow(/exited unexpectedly/);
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

/** The process id of the worker that runs the next task. */
async function workerPid() {
  return (await run('pid')).result.sdl;
}

test('abort kills a worker stuck without returning to its event loop', async ({ expect }) => {
  createScheduler();
  const stuck = Number(await workerPid());
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 50);
  await expect(run('hang', controller.signal)).rejects.toThrow('Task aborted');
  await expect.poll(() => isAlive(stuck)).toBe(false);
  expect(Number(await workerPid())).not.toBe(stuck);
});

test('a worker above its RSS limit is killed, failing the task with ERR_WORKER_OUT_OF_MEMORY', async ({
  expect,
}) => {
  createScheduler(1, 128);
  const before = await workerPid();
  await expect(run('alloc:256')).rejects.toMatchObject({ code: 'ERR_WORKER_OUT_OF_MEMORY' });
  expect(await workerPid()).not.toBe(before);
});

test('a worker above its heap limit fails the task with ERR_WORKER_OUT_OF_MEMORY', async ({
  expect,
}) => {
  createScheduler(1, 4096);
  await expect(run('heap-oom')).rejects.toMatchObject({ code: 'ERR_WORKER_OUT_OF_MEMORY' });
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
});

test('reports the larger of the heap and RSS peaks', async ({ expect }) => {
  createScheduler();
  // 51.2 MB of a 256 MB RSS limit; the stub's heap peak is not reported.
  await expect(run(`rss:${51.2 * MB}`)).resolves.toMatchObject({ memoryPeakRatio: 0.2 });
});

test('replaces a worker whose RSS stayed above half of its limit', async ({ expect }) => {
  createScheduler();
  const first = await workerPid();
  await run(`rss:${64 * MB}`);
  expect(await workerPid()).toBe(first);
  await run(`rss:${129 * MB}`);
  expect(await workerPid()).not.toBe(first);
});

function isAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

test('a replaced worker exits before its replacement starts, under load', async ({ expect }) => {
  createScheduler(2);
  processes.maxAlive = processes.alive;
  // Every task leaves its worker above the recycle threshold, so each one replaces its worker,
  // while the other tasks wait for a slot.
  await expect(
    Promise.all(Array.from({ length: 8 }, () => run(`rss:${200 * MB}`))),
  ).resolves.toHaveLength(8);
  expect(processes.maxAlive).toBe(2);
});

test('a task waits for the replacement of a worker that crashed while idle', async ({ expect }) => {
  createScheduler(1);
  await expect(run('exit')).rejects.toThrow(/exited/);
  // Queued right away, while the old process may still be exiting.
  await expect(run('ok')).resolves.toMatchObject({ result: { sdl: 'ok' } });
  expect(processes.alive).toBe(1);
});
