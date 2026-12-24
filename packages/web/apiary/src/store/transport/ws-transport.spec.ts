import { describe, expect, it } from 'vitest';
import { createWebSocketTransport } from './ws-transport';

type Message = Record<string, unknown>;

/** A socket whose server answers `connection_init` and the operation with what a test hands it. */
const fakeSocket = (answers: { init?: Message; operation?: (Message | { close: number })[] }) =>
  class FakeSocket {
    static OPEN = 1;
    static last: FakeSocket;
    readyState = 1;
    sent: Message[] = [];
    closed = false;
    onopen?: () => void;
    onmessage?: (event: { data: string }) => void;
    onclose?: (event: { code: number }) => void;

    readonly url: string;
    readonly protocol: string;

    constructor(url: string, protocol: string) {
      this.url = url;
      this.protocol = protocol;
      FakeSocket.last = this;
      queueMicrotask(() => this.onopen?.());
    }

    send(text: string) {
      const message = JSON.parse(text) as Message;
      this.sent.push(message);
      if (message.type === 'connection_init') {
        this.receive(answers.init ?? { type: 'connection_ack' });
      }
      if (message.type === 'subscribe' || message.type === 'start') {
        for (const answer of answers.operation ?? []) {
          if ('close' in answer) {
            const code = answer.close as number;
            queueMicrotask(() => this.onclose?.({ code }));
          } else {
            this.receive(answer);
          }
        }
      }
    }

    close() {
      this.closed = true;
    }

    receive(message: Message) {
      queueMicrotask(() => this.onmessage?.({ data: JSON.stringify(message) }));
    }
  };

const run = async (
  Socket: ReturnType<typeof fakeSocket>,
  options: { legacy?: boolean; signal?: AbortSignal; onResult?: () => void } = {},
) => {
  const transport = createWebSocketTransport({
    endpoint: 'https://example.com/graphql',
    headers: { authorization: 'Bearer abc' },
    legacy: options.legacy,
    WebSocket: Socket as unknown as typeof WebSocket,
  });
  const results = [];
  for await (const result of transport.execute(
    { query: 'subscription { n }' },
    { signal: options.signal },
  )) {
    results.push(result);
    options.onResult?.();
  }
  return results;
};

describe('WebSocket transport', () => {
  it('speaks graphql-ws: init with the headers, subscribe, then yields each result', async () => {
    const Socket = fakeSocket({
      operation: [
        { id: '1', type: 'next', payload: { data: { n: 1 } } },
        { id: '1', type: 'next', payload: { data: { n: 2 } } },
        { id: '1', type: 'complete' },
      ],
    });

    expect(await run(Socket)).toEqual([{ data: { n: 1 } }, { data: { n: 2 } }]);
    expect(Socket.last.url).toBe('wss://example.com/graphql');
    expect(Socket.last.protocol).toBe('graphql-transport-ws');
    expect(Socket.last.sent[0]).toEqual({
      type: 'connection_init',
      payload: { authorization: 'Bearer abc' },
    });
    expect(Socket.last.sent[1]).toMatchObject({ id: '1', type: 'subscribe' });
    expect(Socket.last.closed).toBe(true);
  });

  it('speaks the legacy protocol: start, data, and one error as a list', async () => {
    const Socket = fakeSocket({
      operation: [
        { id: '1', type: 'data', payload: { data: { n: 1 } } },
        { id: '1', type: 'error', payload: { message: 'Not allowed' } },
      ],
    });

    expect(await run(Socket, { legacy: true })).toEqual([
      { data: { n: 1 } },
      { errors: [{ message: 'Not allowed' }] },
    ]);
    expect(Socket.last.protocol).toBe('graphql-ws');
    expect(Socket.last.sent.map(message => message.type)).toEqual([
      'connection_init',
      'start',
      'stop',
    ]);
  });

  it('passes on the list of errors graphql-ws sends', async () => {
    const Socket = fakeSocket({
      operation: [{ id: '1', type: 'error', payload: [{ message: 'a' }, { message: 'b' }] }],
    });

    expect(await run(Socket)).toEqual([{ errors: [{ message: 'a' }, { message: 'b' }] }]);
  });

  it('fails when the endpoint refuses the connection or closes it early', async () => {
    await expect(run(fakeSocket({ init: { type: 'connection_error' } }))).rejects.toThrow(
      'The endpoint refused the connection.',
    );
    await expect(run(fakeSocket({ operation: [{ close: 4401 }] }))).rejects.toThrow(
      'The endpoint closed the connection (4401).',
    );
  });

  it('tells the server it is done when the run is stopped', async () => {
    const Socket = fakeSocket({
      operation: [{ id: '1', type: 'next', payload: { data: { n: 1 } } }],
    });
    const controller = new AbortController();

    const results = await run(Socket, {
      signal: controller.signal,
      onResult: () => controller.abort(),
    });

    expect(results).toEqual([{ data: { n: 1 } }]);
    expect(Socket.last.sent.at(-1)).toEqual({ id: '1', type: 'complete' });
    expect(Socket.last.closed).toBe(true);
  });
});
