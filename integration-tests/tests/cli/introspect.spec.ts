import { AddressInfo } from 'node:net';
import { parse } from 'graphql';
import { createSchema, createYoga } from 'graphql-yoga';
import { buildSubgraphSchema } from '@apollo/subgraph';
import { useDisableIntrospection } from '@graphql-yoga/plugin-disable-introspection';
import { createServer } from '@hive/service-common';
import { introspect } from '../../testkit/cli';
import { createHTTPGraphQLServer } from '../../testkit/graphql-server';

test.concurrent('can introspect monolith GraphQL service', async ({ expect }) => {
  const server = await createHTTPGraphQLServer();
  await expect(introspect([server.url + '/graphql'])).resolves.toMatchInlineSnapshot(`
    schema {
      query: Query
    }

    type Query {
      hello: String!
    }
  `);
});

test.concurrent('can introspect federation GraphQL service', async ({ expect }) => {
  const server = await createHTTPGraphQLServer();
  const url = server.url + '/graphql-federation';
  const result = await introspect([url]);
  const forceResult = await introspect(['-t', 'federation', url]);
  expect(result).toEqual(forceResult);
  expect(result).toMatchInlineSnapshot(`
    extend type Query {
      me: User
      user(id: ID!): User
      users: [User]
    }

    type User @key(fields: "id") {
      id: ID!
      name: String
      username: String
    }

    type Query
  `);
});

test.concurrent('can introspect protected monolith with header', async ({ expect }) => {
  const server = await createHTTPGraphQLServer();
  await expect(introspect([server.url + '/graphql-protected', '-H', 'x-auth:AUTH_AUTH_BABY']))
    .resolves.toMatchInlineSnapshot(`
    schema {
      query: Query
    }

    type Query {
      hello: String!
    }
  `);
});

test.concurrent('can introspect protected federation with header', async ({ expect }) => {
  const server = await createHTTPGraphQLServer();
  await expect(
    introspect([server.url + '/graphql-federation-protected', '-H', 'x-auth:AUTH_AUTH_BABY']),
  ).resolves.toMatchInlineSnapshot(`
    extend type Query {
      me: User
      user(id: ID!): User
      users: [User]
    }

    type User @key(fields: "id") {
      id: ID!
      name: String
      username: String
    }

    type Query
  `);
});

test.concurrent(
  'error handling on server with introspection is disabled and _service does not respond',
  async ({ expect }) => {
    const server = await createHTTPGraphQLServer();
    const command = introspect([server.url + '/graphql-no-introspection']);
    await expect(command).rejects.toThrow('Could not get introspection result from the service');
    await expect(command).rejects.toThrow(`'${server.url}/graphql-no-introspection'.`);
    await expect(command).rejects.toThrow('[116]');
    await expect(command).rejects.not.toThrow('[115]');
  },
);

test.concurrent(
  'can introspect federated service even if introspection is disabled',
  async ({ expect }) => {
    const server = await createHTTPGraphQLServer();
    const command = introspect([server.url + '/graphql-federation-no-introspection']);

    await expect(command).resolves.toContain('type Query {');
  },
);

test.concurrent('error is thrown when _service exists but fails', async ({ expect }) => {
  const server = await createHTTPGraphQLServer();
  const command = introspect([server.url + '/graphql-bad-service']);

  await expect(command).rejects.toThrow('Could not get introspection result from the service');
  await expect(command).rejects.toThrow(`'${server.url}/graphql-bad-service'.`);
  await expect(command).rejects.toThrow('[116]');
  await expect(command).rejects.not.toThrow('[115]');
});

test.concurrent(
  'error is thrown when _service exists but fails and federation is explicitly defined',
  async ({ expect }) => {
    const server = await createHTTPGraphQLServer();
    const command = introspect([server.url + '/graphql-bad-service', '--type', 'federation']);

    await expect(command).rejects.toThrow('Could not get introspection result from the service');
    await expect(command).rejects.toThrow(`'${server.url}/graphql-bad-service'.`);
    await expect(command).rejects.toThrow('[116]');
    await expect(command).rejects.not.toThrow('[115]');
  },
);

test.concurrent(
  'federation can be introspected when explicitly defined even if introspection is disabled',
  async ({ expect }) => {
    const server = await createHTTPGraphQLServer();
    const command = introspect([
      server.url + '/graphql-federation-no-introspection',
      '--type',
      'federation',
    ]);

    await expect(command).resolves.toContain('type Query {');
  },
);
