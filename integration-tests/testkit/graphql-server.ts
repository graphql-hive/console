import { AddressInfo } from 'node:net';
import { parse } from 'graphql';
import { createSchema, createYoga } from 'graphql-yoga';
import { buildSubgraphSchema } from '@apollo/subgraph';
import { useDisableIntrospection } from '@graphql-yoga/plugin-disable-introspection';
import { createServer } from '@hive/service-common';

export async function createHTTPGraphQLServer() {
  const server = await createServer({
    sentryErrorHandler: false,
    log: {
      requests: false,
      level: 'silent',
    },
    name: '',
  });

  const yoga = createYoga({
    logging: false,
    schema: createSchema({
      typeDefs: /* GraphQL */ `
        type Query {
          hello: String!
        }
      `,
    }),
  });

  const yogaProtected = createYoga({
    graphqlEndpoint: '/graphql-protected',
    logging: false,
    schema: createSchema({
      typeDefs: /* GraphQL */ `
        type Query {
          hello: String!
        }
      `,
    }),
    plugins: [
      {
        onRequest(ctx) {
          if (ctx.request.headers.get('x-auth') !== 'AUTH_AUTH_BABY') {
            ctx.endResponse(new Response('Nah', { status: 403 }));
            return;
          }
        },
      },
    ],
  });

  const yogaFederation = createYoga({
    graphqlEndpoint: '/graphql-federation',
    logging: false,
    schema: buildSubgraphSchema([
      {
        typeDefs: parse(/* GraphQL */ `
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
        `),
      },
    ]),
  });

  const yogaFederationProtected = createYoga({
    graphqlEndpoint: '/graphql-federation-protected',
    logging: false,
    schema: buildSubgraphSchema([
      {
        typeDefs: parse(/* GraphQL */ `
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
        `),
      },
    ]),
    plugins: [
      {
        onRequest(ctx) {
          if (ctx.request.headers.get('x-auth') !== 'AUTH_AUTH_BABY') {
            ctx.endResponse(new Response('Nah', { status: 403 }));
            return;
          }
        },
      },
    ],
  });

  const yogaNoIntrospection = createYoga({
    logging: false,
    graphqlEndpoint: '/graphql-no-introspection',
    schema: createSchema({
      typeDefs: /* GraphQL */ `
        type Query {
          hello: String!
        }
      `,
    }),
    plugins: [useDisableIntrospection()],
  });

  const yogaBadService = createYoga({
    logging: false,
    graphqlEndpoint: '/graphql-bad-service',
    schema: createSchema({
      typeDefs: /* GraphQL */ `
        type _Service {
          sdl: String
        }

        type Query {
          _service: _Service
          hello: String!
        }
      `,
      resolvers: {
        Query: {
          _service: () => {
            throw new Error('Something went wrong');
          },
        },
      },
    }),
  });

  const yogaFederationNoIntrospection = createYoga({
    graphqlEndpoint: '/graphql-federation-no-introspection',
    logging: false,
    schema: buildSubgraphSchema([
      {
        typeDefs: parse(/* GraphQL */ `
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
        `),
      },
    ]),
    plugins: [useDisableIntrospection()],
  });

  server.route({
    // Bind to the Yoga's endpoint to avoid rendering on any path
    url: yoga.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yoga.handleNodeRequestAndResponse(req, reply),
  });

  server.route({
    // Bind to the Yoga's endpoint to avoid rendering on any path
    url: yogaProtected.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yogaProtected.handleNodeRequestAndResponse(req, reply),
  });

  server.route({
    // Bind to the Yoga's endpoint to avoid rendering on any path
    url: yogaFederation.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yogaFederation.handleNodeRequestAndResponse(req, reply),
  });

  server.route({
    // Bind to the Yoga's endpoint to avoid rendering on any path
    url: yogaFederationProtected.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yogaFederationProtected.handleNodeRequestAndResponse(req, reply),
  });

  server.route({
    // Bind to the Yoga's endpoint to avoid rendering on any path
    url: yogaFederationNoIntrospection.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yogaFederationNoIntrospection.handleNodeRequestAndResponse(req, reply),
  });

  server.route({
    url: yogaNoIntrospection.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yogaNoIntrospection.handleNodeRequestAndResponse(req, reply),
  });

  server.route({
    url: yogaBadService.graphqlEndpoint,
    method: ['GET', 'POST', 'OPTIONS'],
    handler: (req, reply) => yogaBadService.handleNodeRequestAndResponse(req, reply),
  });

  await server.listen({
    port: 0,
    host: '0.0.0.0',
  });

  return {
    url: 'http://localhost:' + (server.server.address() as AddressInfo).port,
    [Symbol.asyncDispose]: () => {
      server.close();
    },
  };
}
