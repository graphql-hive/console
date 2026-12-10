import { parentPort, threadId } from 'node:worker_threads';

// The `raw` field of the first schema is interpreted as a command.
const okResult = {
  errors: [],
  sdl: 'ok',
  supergraph: null,
  contracts: null,
  tags: null,
  schemaMetadata: null,
  metadataAttributes: null,
};

const retained = [];

parentPort.on('message', message => {
  const command = message.data.args.schemas[0].raw;
  const reply = (result = okResult, ctx) =>
    parentPort.postMessage({
      event: 'compositionResult',
      id: message.id,
      data: { type: message.data.type, result },
      ctx,
    });

  if (command === 'ok') {
    reply();
  } else if (command === 'thread-id') {
    reply({ ...okResult, sdl: String(threadId) });
  } else if (command.startsWith('wasm:')) {
    // As a native composition reports the WebAssembly memory of the worker.
    reply(okResult, {
      wasmMemoryBytes: Number(command.slice('wasm:'.length)),
      federationComposition: { path: 'native', hasContracts: false, durationMs: 1 },
    });
  } else if (command === 'wasm-trap') {
    // As a native composition that panicked: an unexpected composition error, and a trapped instance.
    reply(okResult, { wasmTrapped: true });
  } else if (command === 'wasm-oom') {
    // As a native composition beyond the WebAssembly memory limit fails.
    const err = Object.assign(new Error('Composition exceeded the WebAssembly memory limit'), {
      code: 'ERR_WASM_MEMORY_LIMIT',
    });
    parentPort.postMessage({ event: 'error', id: message.id, err, code: err.code });
  } else if (command.startsWith('sleep:')) {
    setTimeout(reply, Number(command.slice('sleep:'.length)));
  } else if (command === 'error') {
    parentPort.postMessage({ event: 'error', id: message.id, err: new Error('stub error') });
  } else if (command === 'hang') {
  } else if (command === 'busy') {
    // Never returns to the event loop, as a long synchronous composition.
    for (;;) {}
  } else if (command === 'heap-oom') {
    for (;;) retained.push(new Array(100_000).fill(Math.random()));
  } else if (command === 'exit') {
    process.exit(3);
  } else if (command === 'crash') {
    setImmediate(() => {
      throw new Error('stub crash');
    });
  } else {
    throw new Error(`Unknown command: ${command}`);
  }
});
