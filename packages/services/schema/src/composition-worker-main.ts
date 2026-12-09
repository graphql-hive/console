import 'reflect-metadata';
import { createMessagePortLogger } from '../../api/src/modules/shared/providers/logger';
import { createCompositionWorker, type CompositionWorkerPort } from './composition-worker';
import { env } from './environment';

const send = process.send?.bind(process);
if (!send) {
  throw new Error('This script must be run as a child process with an IPC channel.');
}

// Without the scheduler, nothing would ever stop this process.
process.on('disconnect', () => process.exit(0));

const port = {
  on: (event, listener) => process.on(event, listener),
  postMessage: message => send(message),
} satisfies CompositionWorkerPort;

createCompositionWorker({
  baseLogger: createMessagePortLogger({ postMessage: message => send(message) }),
  port,
  env,
});
