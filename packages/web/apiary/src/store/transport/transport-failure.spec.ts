import { describe, expect, it } from 'vitest';
import { createTransport } from './transport';

// The real executor: it answers a failed fetch with an error result instead of throwing.
describe('createTransport (a request with no answer)', () => {
  it('throws the fetch error, so the run is not counted as completed', async () => {
    const transport = createTransport({
      endpoint: 'http://localhost/graphql',
      fetch: () => Promise.reject(new TypeError('Failed to fetch')),
    });

    const run = async () => {
      for await (const _result of transport.execute({ query: '{ ok }' })) {
        // nothing is expected
      }
    };

    await expect(run()).rejects.toThrow('Failed to fetch');
  });
});
