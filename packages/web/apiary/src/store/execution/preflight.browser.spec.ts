import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PREFLIGHT_TIMEOUT_MS,
  runPreflightInWorker,
  type PreflightLog,
  type PreflightRunOptions,
} from './preflight';

const run = (script: string, options: Partial<PreflightRunOptions> = {}) => {
  const logs: Omit<PreflightLog, 'at'>[] = [];
  const outcome = runPreflightInWorker(script, {
    environment: { host: 'example.com' },
    signal: new AbortController().signal,
    onLog: log => logs.push(log),
    prompt: () => Promise.resolve(null),
    ...options,
  });
  return { logs, outcome };
};

afterEach(() => {
  vi.useRealTimers();
});

describe('a preflight script in its sandbox', () => {
  it('reaches lab, with the globals around it hidden by name and from this', async () => {
    const { logs, outcome } = run(`
      lab.environment.set('seesWindow', typeof window);
      lab.environment.set('seesSelf', typeof self);
      lab.environment.set('seesStorage', typeof indexedDB);
      lab.environment.set('thisTimers', typeof this.setTimeout);
      lab.environment.set('origin', (function () { return this; })().location.origin);
      lab.environment.set('subtle', typeof crypto.subtle);
      lab.environment.set('token', 'abc-' + lab.environment.get('host'));
      lab.environment.set('dropped', { nested: true });
      lab.request.headers.set('x-from-script', '1');
      console.log('signed in', { as: 'ada' });
      lab.environment.set('pem', 'first\\nsecond');
    `);

    expect(await outcome).toEqual({
      ok: true,
      environment: {
        host: 'example.com',
        seesWindow: 'undefined',
        seesSelf: 'undefined',
        seesStorage: 'undefined',
        thisTimers: 'undefined',
        origin: 'null',
        subtle: 'object',
        token: 'abc-example.com',
      },
      headers: { 'x-from-script': '1' },
    });
    expect(logs).toContainEqual({ level: 'log', message: 'signed in {"as":"ada"}', line: 11 });
    expect(logs.some(log => log.level === 'warn' && log.message.includes('"dropped"'))).toBe(true);
    expect(logs.some(log => log.level === 'warn' && log.message.includes('"pem"'))).toBe(true);
  });

  it('fails with the error and the line it was thrown on, and keeps the env variables it was given', async () => {
    const { logs, outcome } = run('const first = 1;\ntoken.trim();');

    expect(await outcome).toEqual({
      ok: false,
      error: 'ReferenceError: token is not defined',
      environment: { host: 'example.com' },
      headers: {},
    });
    expect(logs).toContainEqual({
      level: 'error',
      message: 'ReferenceError: token is not defined',
      line: 2,
    });
  });

  it('stops when the run is stopped', async () => {
    const controller = new AbortController();
    const { outcome } = run('await new Promise(() => {});', { signal: controller.signal });

    controller.abort();

    expect(await outcome).toMatchObject({ ok: false, error: 'Stopped' });
  });

  it('is ended when it runs too long', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    // The first log shows the frame has started, so the clock that ends is the script's.
    let started = () => {};
    const up = new Promise<void>(resolve => (started = resolve));
    const { outcome } = run("console.log('up');\nawait new Promise(() => {});", {
      onLog: () => started(),
    });
    await up;

    vi.advanceTimersByTime(PREFLIGHT_TIMEOUT_MS);

    expect(await outcome).toMatchObject({
      ok: false,
      error: 'The script ran for more than 30 seconds',
    });
  });
});
