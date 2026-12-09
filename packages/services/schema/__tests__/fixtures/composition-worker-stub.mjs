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

process.on('message', message => {
  const command = message.data.args.schemas[0].raw;
  const reply = (result = okResult, ctx) =>
    process.send({
      event: 'compositionResult',
      id: message.id,
      data: { type: 'single', result },
      ctx,
    });

  if (command === 'ok') {
    reply();
  } else if (command === 'pid') {
    reply({ ...okResult, sdl: String(process.pid) });
  } else if (command.startsWith('rss:')) {
    reply(okResult, { rssBytes: Number(command.slice('rss:'.length)) });
  } else if (command.startsWith('sleep:')) {
    setTimeout(reply, Number(command.slice('sleep:'.length)));
  } else if (command === 'error') {
    process.send({ event: 'error', id: message.id, err: new Error('stub error') });
  } else if (command === 'hang') {
    // Blocks the process as native code would: no message or signal handler runs again.
    for (;;) {}
  } else if (command.startsWith('alloc:')) {
    // Memory outside the JS heap, as the native composition allocates, touched so it is resident.
    retained.push(Buffer.alloc(Number(command.slice('alloc:'.length)) * 1024 * 1024, 1));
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
