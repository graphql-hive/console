import type { ExecutionResult, Transport } from './types';

export type WebSocketTransportOptions = {
  endpoint: string;
  headers?: Record<string, string>;
  /** `legacy` speaks subscriptions-transport-ws; otherwise graphql-ws. */
  legacy?: boolean;
  /** Swapped in by tests. */
  WebSocket?: typeof globalThis.WebSocket;
};

const toSocketUrl = (endpoint: string) => endpoint.replace(/^http/, 'ws');

const OPERATION_ID = '1';

/**
 * One operation over one WebSocket, in either of the two protocols servers speak. The headers go
 * in the payload of `connection_init`, since a browser cannot set headers on a WebSocket.
 */
export const createWebSocketTransport = ({
  endpoint,
  headers = {},
  legacy = false,
  WebSocket: Socket = globalThis.WebSocket,
}: WebSocketTransportOptions): Transport => ({
  async *execute(request, options) {
    const socket = new Socket(
      toSocketUrl(endpoint),
      legacy ? 'graphql-ws' : 'graphql-transport-ws',
    );
    const queue: ExecutionResult[] = [];
    let done = false;
    let failure: Error | undefined;
    let wake: (() => void) | undefined;
    const send = (message: Record<string, unknown>) => socket.send(JSON.stringify(message));
    const notify = () => {
      wake?.();
      wake = undefined;
    };

    socket.onopen = () => send({ type: 'connection_init', payload: headers });
    socket.onmessage = event => {
      const message = JSON.parse(String(event.data)) as { type: string; payload?: unknown };
      if (message.type === 'connection_ack') {
        send({
          id: OPERATION_ID,
          type: legacy ? 'start' : 'subscribe',
          payload: {
            query: request.query,
            variables: request.variables,
            operationName: request.operationName,
            extensions: request.extensions,
          },
        });
      } else if (message.type === 'next' || message.type === 'data') {
        queue.push(message.payload as ExecutionResult);
      } else if (message.type === 'error') {
        // graphql-ws sends a list of errors; the legacy protocol sends one.
        const errors = Array.isArray(message.payload) ? message.payload : [message.payload];
        queue.push({ errors });
        done = true;
      } else if (message.type === 'complete') {
        done = true;
      } else if (message.type === 'ping') {
        send({ type: 'pong' });
      } else if (message.type === 'connection_error') {
        failure = new Error('The endpoint refused the connection.');
      }
      notify();
    };
    socket.onerror = () => {
      failure ??= new Error('The WebSocket connection failed.');
      notify();
    };
    socket.onclose = event => {
      if (!done) failure ??= new Error(`The endpoint closed the connection (${event.code}).`);
      done = true;
      notify();
    };

    const abort = () => {
      done = true;
      notify();
    };
    options?.signal?.addEventListener('abort', abort);

    try {
      for (;;) {
        const next = queue.shift();
        if (next) {
          yield next;
          continue;
        }
        if (failure) throw failure;
        if (done) return;
        await new Promise<void>(resolve => {
          wake = resolve;
        });
      }
    } finally {
      options?.signal?.removeEventListener('abort', abort);
      if (socket.readyState === Socket.OPEN) {
        send({ id: OPERATION_ID, type: legacy ? 'stop' : 'complete' });
      }
      socket.close(1000);
    }
  },
});
