import { expect, it } from 'vitest';
import { curlCommand } from './curl-command';

it('writes the request as a curl command a shell can run', () => {
  const command = curlCommand({
    endpoint: 'https://example.com/graphql',
    headers: { authorization: 'Bearer abc' },
    query: `{ product(upc: "it's") { name } }`,
    variables: { first: 2 },
  });

  expect(command).toBe(
    [
      `curl 'https://example.com/graphql' \\`,
      `  -H 'content-type: application/json' \\`,
      `  -H 'authorization: Bearer abc' \\`,
      `  --data-raw '{"query":"{ product(upc: \\"it'\\''s\\") { name } }","variables":{"first":2}}'`,
    ].join('\n'),
  );
});
