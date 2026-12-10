import { EventEmitter } from 'node:events';
import type { MessagePort } from 'node:worker_threads';
import type { Logger } from '../../api/src/modules/shared/providers/logger';
import {
  createCompositionWorker,
  type CompositionEvent,
  type CompositionResultEvent,
  type ErrorResultEvent,
} from '../src/composition-worker';
import type { env } from '../src/environment';
import { setNativeCompositionMemoryLimit } from '../src/lib/compose';

type PostedEvent = CompositionResultEvent | ErrorResultEvent;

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

const pending = new Map<string, (event: PostedEvent) => void>();
const port = new EventEmitter() as EventEmitter & { postMessage(event: PostedEvent): void };
port.postMessage = event => pending.get(event.id)?.(event);

createCompositionWorker({
  baseLogger: createLogger(),
  port: port as unknown as MessagePort,
  env: {
    encryptionSecret: 'secret',
    timings: { schemaExternalCompositionTimeout: 1_000 },
    transformExternalSupergraphToPublicSdl: false,
    compositionWorker: { count: 1, maxOldGenerationSizeMb: 512, maxWasmMemoryMb: 1024 },
  } as typeof env,
});

function compose(data: CompositionEvent['data']) {
  const id = crypto.randomUUID();
  const result = new Promise<PostedEvent>(resolve => pending.set(id, resolve));
  port.emit('message', {
    event: 'composition',
    id,
    taskId: id,
    requestId: 'request',
    data,
  } satisfies CompositionEvent);
  return result;
}

const invalidSchema = { raw: 'iliketurtles', source: 'stub', url: null };

test.each<CompositionEvent['data']>([
  { type: 'single', args: { schemas: [invalidSchema] } },
  { type: 'stitching', args: { schemas: [invalidSchema] } },
  {
    type: 'federation',
    args: {
      schemas: [invalidSchema],
      external: null,
      native: true,
      contracts: undefined,
    },
  },
])('a syntax error in a submitted $type SDL is reported as a graphql error', async data => {
  await expect(compose(data)).resolves.toMatchObject({
    event: 'compositionResult',
    data: {
      type: data.type,
      result: {
        sdl: null,
        errors: [{ source: 'graphql', message: expect.stringMatching(/Syntax Error/) }],
      },
    },
  });
});

test('a federation composition reports its composition duration', async () => {
  const event = await compose({
    type: 'federation',
    args: {
      schemas: [
        {
          raw: /* GraphQL */ `
            extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

            type Query {
              hello: String
            }
          `,
          source: 'hello',
          url: null,
        },
      ],
      external: null,
      native: true,
      contracts: undefined,
    },
  });

  expect(event).toMatchObject({
    event: 'compositionResult',
    data: { result: { errors: [] } },
    ctx: {
      federationComposition: {
        path: 'native',
        hasContracts: false,
        durationMs: expect.any(Number),
      },
    },
  });
});

/** A native federation composition of one subgraph with `types` types of 20 fields each. */
function nativeFederation(types = 1): CompositionEvent['data'] {
  const fields = Array.from({ length: 20 }, (_, i) => `field${i}: String`).join(' ');
  const sdl = [
    'extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])',
    ...Array.from({ length: types }, (_, i) => `type T${i} { ${fields} }`),
    `type Query { ${Array.from({ length: types }, (_, i) => `t${i}: T${i}`).join(' ')} }`,
  ].join('\n');
  return {
    type: 'federation',
    args: {
      schemas: [{ raw: sdl, source: 'large', url: null }],
      external: null,
      native: true,
      contracts: undefined,
    },
  };
}

test('a composition reports the memory of the worker', async () => {
  const event = await compose(nativeFederation());
  expect(event.ctx).toMatchObject({
    heapPeakBytes: expect.any(Number),
    wasmMemoryBytes: expect.any(Number),
  });
});

test('a native composition beyond the WebAssembly memory limit fails with ERR_WASM_MEMORY_LIMIT', async () => {
  const before = (await compose(nativeFederation())).ctx?.wasmMemoryBytes;
  expect(before).toEqual(expect.any(Number));
  try {
    // No room to grow: any composition that needs more memory than the instance holds fails.
    setNativeCompositionMemoryLimit(before!);
    await expect(compose(nativeFederation(5_000))).resolves.toMatchObject({
      event: 'error',
      code: 'ERR_WASM_MEMORY_LIMIT',
      ctx: { wasmTrapped: true },
    });
  } finally {
    setNativeCompositionMemoryLimit(null);
  }
  const after = await compose(nativeFederation(5_000));
  expect(after).toMatchObject({
    event: 'compositionResult',
    data: { result: { errors: [] } },
  });
  expect(after.ctx?.wasmTrapped).toBeUndefined();
});
