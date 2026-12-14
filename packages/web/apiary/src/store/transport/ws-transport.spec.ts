import { describe, expect, it } from 'vitest';
import { createWebSocketTransport } from './ws-transport';

class FakeSocket {
  static OPEN = 1;
  static last: FakeSocket;
  readyState = 1;
  sent: Record<string, unknown>[] = [];
  closed = false;
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onerror?: () => void;
  onclose?: (event: { code: number }) => void;

  url: string;
  protocol: string;

  constructor(url: string, protocol: string) {
    this.url = url;
    this.protocol = protocol;
    FakeSocket.last = this;
    queueMicrotask(() => this.onopen?.());
  }

  send(text: string) {
    const message = JSON.parse(text) as Record<string, unknown>;
    this.sent.push(message);
    if (message.type === 'connection_init') this.receive({ type: 'connection_ack' });
    if (message.type === 'subscribe') {
      this.receive({ id: '1', type: 'next', payload: { data: { n: 1 } } });
      this.receive({ id: '1', type: 'next', payload: { data: { n: 2 } } });
      this.receive({ id: '1', type: 'complete' });
    }
  }

  close() {
    this.closed = true;
  }

  private receive(message: unknown) {
    queueMicrotask(() => this.onmessage?.({ data: JSON.stringify(message) }));
  }
}

describe('WebSocket transport', () => {
  it('speaks graphql-ws: init with the headers, subscribe, then yields each result', async () => {
    const transport = createWebSocketTransport({
      endpoint: 'https://example.com/graphql',
      headers: { authorization: 'Bearer abc' },
      WebSocket: FakeSocket as unknown as typeof WebSocket,
    });

    const results = [];
    for await (const result of transport.execute({ query: 'subscription { n }' })) {
      results.push(result);
    }

    expect(results).toEqual([{ data: { n: 1 } }, { data: { n: 2 } }]);
    expect(FakeSocket.last.url).toBe('wss://example.com/graphql');
    expect(FakeSocket.last.protocol).toBe('graphql-transport-ws');
    expect(FakeSocket.last.sent[0]).toEqual({
      type: 'connection_init',
      payload: { authorization: 'Bearer abc' },
    });
    expect(FakeSocket.last.sent[1]).toMatchObject({ id: '1', type: 'subscribe' });
    expect(FakeSocket.last.closed).toBe(true);
  });
});
