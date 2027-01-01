import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExecutionResult, Transport } from '../../transport/types';

const { executeMock } = vi.hoisted(() => ({
  executeMock: vi.fn<Transport['execute']>(),
}));

vi.mock('../../transport/transport', () => ({
  createTransport: () => ({ execute: executeMock }),
}));

const { createApiaryStore } = await import('../../store/create-apiary-store');

const iterableOf = (...results: ExecutionResult[]): AsyncIterable<ExecutionResult> =>
  (async function* () {
    for (const result of results) yield await Promise.resolve(result);
  })();

describe('execution slice', () => {
  beforeEach(() => {
    executeMock.mockReset();
  });

  it('executes and stores the final response', async () => {
    executeMock.mockReturnValue(iterableOf({ data: { isTest: true } }));
    const store = createApiaryStore();
    store.getState().setQuery('{ isTest }');

    await store.getState().execute();

    expect(store.getState().status).toBe('idle');
    expect(JSON.parse(store.getState().response)).toEqual({
      data: { isTest: true },
    });
  });

  it('keeps the latest snapshot when multiple results stream', async () => {
    executeMock.mockReturnValue(iterableOf({ data: { n: 1 } }, { data: { n: 2 } }));
    const store = createApiaryStore();
    store.getState().setQuery('subscription { n }');

    await store.getState().execute();

    expect(JSON.parse(store.getState().response)).toEqual({ data: { n: 2 } });
  });

  it('errors on invalid variables JSON without calling transport', async () => {
    const store = createApiaryStore();
    store.getState().setQuery('{ isTest }');
    store.getState().setVariables('{ not valid');

    await store.getState().execute();

    expect(store.getState().status).toBe('error');
    expect(store.getState().error).toMatch(/JSON/);
    expect(executeMock).not.toHaveBeenCalled();
  });

  // Terminal status is identical either way, so pin the whole sequence.
  it('moves through fetching and streaming on the way to idle', async () => {
    executeMock.mockReturnValue(iterableOf({ data: { n: 1 } }, { data: { n: 2 } }));
    const store = createApiaryStore();
    store.getState().setQuery('subscription { n }');

    const seen: string[] = [];
    store.subscribe(state => seen.push(state.status));

    await store.getState().execute();

    expect(seen).toEqual(['fetching', 'streaming', 'streaming', 'idle']);
  });

  it('cancel aborts the signal and stops further writes', async () => {
    let resumeStream!: () => void;
    const gate = new Promise<void>(resolve => {
      resumeStream = resolve;
    });

    let firstChunkConsumed!: () => void;
    const firstChunk = new Promise<void>(resolve => {
      firstChunkConsumed = resolve;
    });

    let signal: AbortSignal | undefined;
    executeMock.mockImplementation((_request, options) => {
      signal = options?.signal;
      return (async function* () {
        yield { data: { n: 1 } };
        // Resumes only when the consumer pulls again, so chunk one is written.
        firstChunkConsumed();
        await gate;
        yield { data: { n: 2 } };
      })();
    });

    const store = createApiaryStore();
    store.getState().setQuery('subscription { n }');

    const running = store.getState().execute();
    await firstChunk;
    const responseBeforeCancel = store.getState().response;

    store.getState().cancel();
    resumeStream();
    await running;

    expect(signal?.aborted).toBe(true);
    expect(store.getState().status).toBe('idle');
    expect(store.getState().response).toBe(responseBeforeCancel);
  });

  it('aborts the previous run when execute is called again', async () => {
    const signals: (AbortSignal | undefined)[] = [];
    executeMock.mockImplementation((_request, options) => {
      signals.push(options?.signal);
      return iterableOf({ data: { ok: true } });
    });

    const store = createApiaryStore();
    store.getState().setQuery('{ ok }');

    await store.getState().execute();
    await store.getState().execute();

    expect(signals).toHaveLength(2);
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
  });

  it('parses variables and extensions and forwards them to the transport', async () => {
    executeMock.mockReturnValue(iterableOf({ data: {} }));
    const store = createApiaryStore();
    store.getState().setQuery('query Op($id: ID) { a }');
    store.getState().setVariables('{"id":"42"}');
    store.getState().setExtensions('{ persistedQuery: { version: 1 } }');
    store.getState().setOperationName('Op');

    await store.getState().execute();

    expect(executeMock).toHaveBeenCalledTimes(1);
    const [request, options] = executeMock.mock.calls[0] ?? [];
    expect(request).toEqual({
      query: 'query Op($id: ID) { a }',
      variables: { id: '42' },
      operationName: 'Op',
      extensions: { persistedQuery: { version: 1 } },
    });
    expect(options?.signal).toBeInstanceOf(AbortSignal);
  });

  it('runs the preflight script first and sends what it wrote', async () => {
    executeMock.mockReturnValue(iterableOf({ data: { isTest: true } }));
    const sent: Record<string, string>[] = [];
    const store = createApiaryStore({
      transport: options => {
        sent.push({ ...options.headers, endpoint: options.endpoint });
        return { execute: executeMock };
      },
      preflightRunner: async (_script, { environment, onLog }) => {
        onLog({ level: 'info', message: 'Signed in' });
        return {
          ok: true,
          environment: { ...environment, token: 'abc' },
          headers: { 'x-from-script': '1' },
        };
      },
    });
    store.setState({
      query: '{ isTest }',
      environment: 'host=example.com',
      endpoint: 'https://{{host}}/graphql',
      customHeaders: [{ name: 'authorization', value: 'Bearer {{token}}', enabled: true }],
      preflightScript: 'lab.environment.set("token", "abc")',
      preflightEnabled: true,
    });

    await store.getState().execute();

    expect(sent).toEqual([
      {
        endpoint: 'https://example.com/graphql',
        authorization: 'Bearer abc',
        'x-from-script': '1',
      },
    ]);
    expect(store.getState().environment).toBe('host=example.com\ntoken=abc');
    expect(store.getState().preflight).toMatchObject({ state: 'passed', test: false });
    expect(store.getState().preflightLogs.map(log => log.message)).toEqual([
      'Preflight started',
      'Signed in',
      expect.stringMatching(/^Preflight finished in \d+ ms$/),
    ]);
  });

  it('does not send the operation when the preflight script fails', async () => {
    const store = createApiaryStore({
      preflightRunner: async (_script, { environment }) => ({
        ok: false,
        error: 'TypeError: token is undefined',
        environment,
        headers: {},
      }),
    });
    store.setState({
      query: '{ isTest }',
      preflightScript: 'token.trim()',
      preflightEnabled: true,
    });

    await store.getState().execute();

    expect(executeMock).not.toHaveBeenCalled();
    expect(store.getState()).toMatchObject({
      status: 'error',
      errorKind: 'not-sent',
      error: 'TypeError: token is undefined',
      preflight: { state: 'failed', test: false },
    });
  });

  it('stops the run when a preflight prompt is canceled', async () => {
    const store = createApiaryStore({
      preflightRunner: (_script, { environment, prompt, signal }) =>
        new Promise(resolve => {
          void prompt({ title: 'Email' });
          signal.addEventListener('abort', () =>
            resolve({ ok: false, error: 'Stopped', environment, headers: {} }),
          );
        }),
    });
    store.setState({
      query: '{ isTest }',
      preflightScript: 'lab.prompt("Email")',
      preflightEnabled: true,
    });

    const run = store.getState().execute();
    await vi.waitFor(() => expect(store.getState().preflightPrompt).toEqual({ title: 'Email' }));
    store.getState().answerPreflightPrompt(null);
    await run;

    expect(executeMock).not.toHaveBeenCalled();
    expect(store.getState()).toMatchObject({
      status: 'idle',
      preflightPrompt: undefined,
      preflight: { state: 'stopped' },
    });
  });

  it('fills env values into the variables it sends', async () => {
    executeMock.mockReturnValue(iterableOf({ data: {} }));
    const store = createApiaryStore();
    store.setState({
      query: 'query Op($id: ID) { a }',
      variables: '{"id":"{{orderId}}"}',
      environment: 'orderId=42',
    });

    await store.getState().execute();

    expect(executeMock.mock.calls[0]?.[0].variables).toEqual({ id: '42' });
  });

  describe('recent runs', () => {
    it('keeps the last twenty, newest first, and marks a failed one', async () => {
      const store = createApiaryStore();
      store.getState().setQuery('{ ok }');
      for (let run = 0; run < 21; run++) {
        executeMock.mockReturnValue(iterableOf({ data: { ok: true } }));
        await store.getState().execute();
      }
      executeMock.mockImplementation(() => {
        throw new Error('Failed to fetch');
      });
      await store.getState().execute();

      const runs = store.getState().recentRuns;
      expect(runs).toHaveLength(20);
      expect(runs.map(run => run.failed)).toEqual([true, ...Array<boolean>(19).fill(false)]);
      expect(runs[0]).toMatchObject({ query: '{ ok }', variables: '' });
    });

    it('keeps a subscription that was stopped, and not a query that was', async () => {
      const store = createApiaryStore();
      const stopped = async (query: string) => {
        const streaming = new Promise<void>(resolve => {
          const off = store.subscribe(state => {
            if (state.status === 'streaming') {
              off();
              resolve();
            }
          });
        });
        executeMock.mockImplementation((_request, options) =>
          (async function* (): AsyncGenerator<ExecutionResult> {
            yield { data: { n: 1 } };
            await new Promise<void>(resolve =>
              options?.signal?.addEventListener('abort', () => resolve()),
            );
          })(),
        );
        store.getState().setQuery(query);
        const run = store.getState().execute();
        await streaming;
        store.getState().cancel();
        await run;
      };

      await stopped('{ n }');
      expect(store.getState().recentRuns).toHaveLength(0);

      await stopped('subscription { n }');
      expect(store.getState().recentRuns).toHaveLength(1);
      expect(store.getState().subscription).toBe('stopped');
    });
  });

  describe('a subscription', () => {
    it('listens while events arrive, newest first', async () => {
      let release = () => {};
      executeMock.mockReturnValue(
        (async function* () {
          yield { data: { n: 1 } };
          yield { data: { n: 2 } };
          await new Promise<void>(resolve => (release = resolve));
        })(),
      );
      const store = createApiaryStore();
      store.getState().setQuery('subscription { n }');

      const run = store.getState().execute();
      await vi.waitFor(() => expect(store.getState().events).toHaveLength(2));

      expect(store.getState().subscription).toBe('listening');
      expect(store.getState().events.map(event => JSON.parse(event.result))).toEqual([
        { data: { n: 2 } },
        { data: { n: 1 } },
      ]);

      release();
      await run;
      expect(store.getState().subscription).toBe('disconnected');
    });

    it('keeps its events when the connection is lost', async () => {
      executeMock.mockReturnValue(
        (async function* (): AsyncGenerator<ExecutionResult> {
          yield { data: { n: 1 } };
          throw new Error('Socket closed');
        })(),
      );
      const store = createApiaryStore();
      store.getState().setQuery('subscription { n }');

      await store.getState().execute();

      expect(store.getState()).toMatchObject({
        status: 'idle',
        subscription: 'disconnected',
        error: 'Socket closed',
      });
      expect(store.getState().events).toHaveLength(1);
    });
  });

  it('dispose stops a listening subscription and a script waiting on a prompt', async () => {
    let signal: AbortSignal | undefined;
    executeMock.mockImplementation((_request, options) => {
      signal = options?.signal;
      return (async function* () {
        yield { data: { n: 1 } };
        await new Promise<void>(() => {});
      })();
    });
    const listening = createApiaryStore();
    listening.getState().setQuery('subscription { n }');
    void listening.getState().execute();
    await vi.waitFor(() => expect(listening.getState().events).toHaveLength(1));

    listening.getState().dispose();

    expect(signal?.aborted).toBe(true);
    expect(listening.getState()).toMatchObject({ status: 'idle', subscription: 'stopped' });

    let stopped = false;
    const prompting = createApiaryStore({
      preflightRunner: (_script, { environment, prompt, signal: scriptSignal }) =>
        new Promise(resolve => {
          void prompt({ title: 'Email' });
          scriptSignal.addEventListener('abort', () => {
            stopped = true;
            resolve({ ok: false, error: 'Stopped', environment, headers: {} });
          });
        }),
    });
    prompting.setState({ query: '{ isTest }', preflightScript: 'x', preflightEnabled: true });
    const run = prompting.getState().execute();
    await vi.waitFor(() => expect(prompting.getState().preflightPrompt).toBeDefined());

    prompting.getState().dispose();
    await run;

    expect(stopped).toBe(true);
    expect(prompting.getState().preflightPrompt).toBeUndefined();
  });

  it("keeps the new run's preflight when Run is pressed during the script of the last one", async () => {
    let finishSecond = () => {};
    let calls = 0;
    const store = createApiaryStore({
      preflightRunner: (_script, { environment, prompt, signal }) =>
        new Promise(resolve => {
          calls++;
          if (calls === 1) {
            void prompt({ title: 'Email' });
            signal.addEventListener('abort', () =>
              resolve({ ok: false, error: 'Stopped', environment, headers: {} }),
            );
          } else {
            finishSecond = () => resolve({ ok: true, environment, headers: {} });
          }
        }),
    });
    executeMock.mockReturnValue(iterableOf({ data: { isTest: true } }));
    store.setState({ query: '{ isTest }', preflightScript: 'x', preflightEnabled: true });

    const first = store.getState().execute();
    await vi.waitFor(() => expect(store.getState().preflightPrompt).toBeDefined());
    const second = store.getState().execute();
    await first;

    // The first run's script has ended by now. It says nothing over the second one's.
    expect(store.getState()).toMatchObject({
      preflight: { state: 'running' },
      preflightPrompt: undefined,
    });

    finishSecond();
    await second;
    expect(store.getState()).toMatchObject({ status: 'idle', preflight: { state: 'passed' } });
  });

  it('keeps what is typed in the preflight script as a draft until it is saved', () => {
    const onChange = { preflightScript: vi.fn() };
    const store = createApiaryStore({ initialState: { preflightScript: 'saved()' }, onChange });

    store.getState().setPreflightDraft('typed()');
    expect(store.getState()).toMatchObject({
      preflightScript: 'saved()',
      preflightDraft: 'typed()',
    });
    expect(onChange.preflightScript).not.toHaveBeenCalled();

    store.getState().discardPreflight();
    expect(store.getState().preflightDraft).toBeUndefined();

    store.getState().setPreflightDraft('typed()');
    store.getState().savePreflight();
    expect(store.getState()).toMatchObject({
      preflightScript: 'typed()',
      preflightDraft: undefined,
    });
    expect(onChange.preflightScript).toHaveBeenLastCalledWith('typed()');
  });

  it('asks for a review before a shared script runs, where the host requires one', async () => {
    executeMock.mockReturnValue(iterableOf({ data: {} }));
    const runPreflightScript = vi.fn(() =>
      Promise.resolve({ ok: true as const, environment: {}, headers: {} }),
    );
    const store = createApiaryStore({
      initialState: { query: '{ isTest }', preflightScript: 'shared()', preflightEnabled: true },
      data: { preflight: { requireApproval: true } },
    });
    store.setState({ runPreflightScript });

    const kept = store.getState().execute();
    await vi.waitFor(() => expect(store.getState().preflightApproval?.script).toBe('shared()'));
    store.getState().answerPreflightApproval(false);
    await kept;
    expect(runPreflightScript).not.toHaveBeenCalled();
    expect(executeMock).toHaveBeenCalledTimes(1);
    expect(store.getState().preflightEnabled).toBe(false);

    store.getState().setPreflightEnabled(true);
    store.getState().answerPreflightApproval(true);
    await vi.waitFor(() => expect(store.getState().preflightEnabled).toBe(true));
    await store.getState().execute();
    expect(runPreflightScript).toHaveBeenCalledTimes(1);
    expect(store.getState().preflightApprovedScript).toBe('shared()');
  });
});
