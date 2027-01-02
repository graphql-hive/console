import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { type AddressInfo } from 'node:net';
import { createYoga } from 'graphql-yoga';
import { useDeferStream } from '@graphql-yoga/plugin-defer-stream';
import {
  deepTestSchema,
  enterpriseTestSchema,
  graphiqlTestSchema,
  performanceTestSchema,
  veterinaryOfficeSchema,
} from '../src/shared';
import {
  renderApiaryPage,
  type RenderApiaryPageOptions,
} from '../src/standalone/render-apiary-page';

/**
 * One mount per shared test schema, so a preview that displays schema X can
 * execute against a server that actually knows X. `/graphql` must stay the
 * graphiql schema: it is the default endpoint in packages/state.
 */
const mounts = {
  '/graphql': graphiqlTestSchema,
  '/enterprise': enterpriseTestSchema,
  '/vet': veterinaryOfficeSchema,
  '/performance': performanceTestSchema,
  '/deep': deepTestSchema,
} as const;

// Lab is the page at each path once its bundle is built; until then yoga serves GraphiQL.
const hasLab = existsSync(new URL('../dist/standalone/apiary.js', import.meta.url));

// What a server's config would hold, to see config collections next to a person's own.
const pageOptions: Record<string, RenderApiaryPageOptions> = {
  '/vet': {
    defaultCollections: [
      {
        id: 'front-desk',
        name: 'Front desk',
        operations: [
          {
            id: 'ping',
            name: 'Ping',
            query: 'query Ping {\n  __typename\n}\n',
            headers: '{"x-desk":"front"}',
          },
        ],
      },
    ],
  },
};

// createYoga returns a request handler, not a server, so all five share one
// process and one port. Each serves its own page at its path.
const handlers = new Map(
  Object.entries(mounts).map(([graphqlEndpoint, schema]) => [
    graphqlEndpoint,
    createYoga({
      schema,
      graphqlEndpoint,
      plugins: [useDeferStream()],
      renderGraphiQL: hasLab
        ? opts => renderApiaryPage({ ...opts, ...pageOptions[graphqlEndpoint] })
        : undefined,
    }),
  ]),
);

const server = createServer((request, response) => {
  // Node gives a path-only url, so URL needs a base to parse against.
  const { pathname } = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
  const handler = handlers.get(pathname);

  if (!handler) {
    response.writeHead(404, { 'content-type': 'text/plain' });
    response.end(`No schema mounted at ${pathname}.\n\nMounts:\n${paths()}`);
    return;
  }

  void handler(request, response);
});

const paths = () =>
  Object.keys(mounts)
    .map(path => `  http://localhost:4000${path}`)
    .join('\n');

server.listen(4000, () => {
  const { port } = server.address() as AddressInfo;
  console.log(`🚀 GraphQL Yoga server running on http://localhost:${port}`);
  console.log(paths());
  console.log(
    hasLab
      ? 'Each path serves Lab from dist/standalone.'
      : 'Each path serves GraphiQL. For Lab, run `pnpm build:standalone` and start again.',
  );
});
