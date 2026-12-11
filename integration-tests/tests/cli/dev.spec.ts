/* eslint-disable no-process-env */
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { waitForExpectations } from 'testkit/flow';
import { ProjectType } from 'testkit/gql/graphql';
import { createCLI } from '../../testkit/cli';
import { createHTTPGraphQLServer } from '../../testkit/graphql-server';
import { initSeed } from '../../testkit/seed';

function tmpFile(extension: string) {
  const dir = tmpdir();
  const fileName = randomUUID();
  const filepath = join(dir, `${fileName}.${extension}`);

  return {
    filepath,
    read() {
      return readFile(filepath, 'utf-8');
    },
  };
}

describe('dev', () => {
  test('composes only the locally provided service', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject } = await createOrg();
    const { createTargetAccessToken } = await createProject(ProjectType.Federation);
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    await cli.publish({
      sdl: 'type Query { foo: String }',
      serviceName: 'foo',
      serviceUrl: 'http://localhost/foo',
      expect: 'latest-composable',
    });

    const supergraph = tmpFile('graphql');
    const cmd = cli.dev({
      remote: false,
      services: [
        {
          name: 'bar',
          url: 'http://localhost/bar',
          sdl: 'type Query { bar: String }',
        },
      ],
      write: supergraph.filepath,
    });

    await expect(cmd).resolves.toMatch(supergraph.filepath);
    await expect(supergraph.read()).resolves.toMatch('http://localhost/bar');
    await expect(supergraph.read()).resolves.not.toMatch('http://localhost/foo');
  });

  test.concurrent(
    'fails to introspect a protected subgraph without a header',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: false,
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql-federation-protected',
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).rejects.toThrow();
    },
  );

  test.concurrent('introspects a protected subgraph using --header', async ({ expect }) => {
    const server = await createHTTPGraphQLServer();
    const { createOrg } = await initSeed().createOwner();
    const { createProject } = await createOrg();
    const { createTargetAccessToken } = await createProject(ProjectType.Federation);
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    const supergraph = tmpFile('graphql');
    const cmd = cli.dev({
      remote: false,
      headers: ['x-auth:AUTH_AUTH_BABY'],
      services: [
        {
          name: 'bar',
          url: server.url + '/graphql-federation-protected',
        },
      ],
      write: supergraph.filepath,
    });

    await expect(cmd).resolves.toMatch(supergraph.filepath);
    await expect(supergraph.read()).resolves.toMatch(server.url + '/graphql-federation-protected');
  });

  test.concurrent(
    'applies --header globally when introspecting multiple protected subgraphs',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: false,
        headers: ['x-auth:AUTH_AUTH_BABY'],
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql-federation-protected',
          },
          {
            name: 'baz',
            url: server.url + '/graphql-federation-protected',
          },
        ],
        write: supergraph.filepath,
      });

      // Composition succeeding proves both subgraphs were introspected past the
      // auth header check (an auth failure would instead surface as an
      // introspection/HTTP error, not a successful composition).
      await expect(cmd).resolves.toContain('Composition successful');
    },
  );

  test.concurrent(
    'applies a --header scoped to a service (after --service) only to that service',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: false,
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql-federation-protected',
            headers: ['x-auth:AUTH_AUTH_BABY'],
          },
          {
            name: 'baz',
            url: server.url + '/graphql-federation',
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).resolves.toContain('Composition successful');
    },
  );

  test.concurrent(
    'does not leak a service-scoped --header to other services',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: false,
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql-federation-protected',
            headers: ['x-auth:AUTH_AUTH_BABY'],
          },
          {
            // no header for this service: the scoped header above must not leak here
            name: 'baz',
            url: server.url + '/graphql-federation-protected',
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).rejects.toThrow();
    },
  );

  test.concurrent(
    'a service-scoped --header overrides a global --header of the same name',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: false,
        headers: ['x-auth:WRONG_TOKEN'],
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql-federation-protected',
            headers: ['x-auth:AUTH_AUTH_BABY'],
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).resolves.toContain('Composition successful');
    },
  );
});

describe('dev --remote', () => {
  test('not available for SINGLE project', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject } = await createOrg();
    const { createTargetAccessToken } = await createProject(ProjectType.Single);
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    const cmd = cli.dev({
      remote: true,
      services: [
        {
          name: 'foo',
          url: 'http://localhost/foo',
          sdl: 'type Query { foo: String }',
        },
      ],
    });

    await expect(cmd).rejects.toThrowError(/Only Federation projects are supported/);
  });

  test('not available for STITCHING project', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject } = await createOrg();
    const { createTargetAccessToken } = await createProject(ProjectType.Stitching);
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    const cmd = cli.dev({
      remote: true,
      services: [
        {
          name: 'foo',
          url: 'http://localhost/foo',
          sdl: 'type Query { foo: String }',
        },
      ],
    });

    await expect(cmd).rejects.toThrowError(/Only Federation projects are supported/);
  });

  test('adds a service', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject } = await createOrg();
    const { createTargetAccessToken } = await createProject(ProjectType.Federation);
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    await cli.publish({
      sdl: 'type Query { foo: String }',
      serviceName: 'foo',
      serviceUrl: 'http://localhost/foo',
      expect: 'latest-composable',
    });

    const supergraph = tmpFile('graphql');
    const cmd = cli.dev({
      remote: true,
      services: [
        {
          name: 'bar',
          url: 'http://localhost/bar',
          sdl: 'type Query { bar: String }',
        },
      ],
      write: supergraph.filepath,
    });

    await expect(cmd).resolves.toMatch(supergraph.filepath);
    await expect(supergraph.read()).resolves.toMatch('http://localhost/bar');
  });

  test('replaces a service', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject } = await createOrg();
    const { createTargetAccessToken } = await createProject(ProjectType.Federation);
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    await cli.publish({
      sdl: 'type Query { foo: String }',
      serviceName: 'foo',
      serviceUrl: 'http://example.com/foo',
      expect: 'latest-composable',
    });

    await cli.publish({
      sdl: 'type Query { bar: String }',
      serviceName: 'bar',
      serviceUrl: 'http://example.com/bar',
      expect: 'latest-composable',
    });

    const supergraph = tmpFile('graphql');
    await waitForExpectations(async () => {
      const cmd = cli.dev({
        remote: true,
        services: [
          {
            name: 'bar',
            url: 'http://localhost/bar',
            sdl: 'type Query { bar: String }',
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).resolves.toMatch(supergraph.filepath);
      await expect(supergraph.read()).resolves.toMatch('http://localhost/bar');
    });
  });

  test('uses latest composable version by default', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject, setFeatureFlag } = await createOrg();
    const { createTargetAccessToken, setNativeFederation } = await createProject(
      ProjectType.Federation,
    );
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    await cli.publish({
      sdl: /* GraphQL */ `
        extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

        type Query {
          foo: String
        }

        type User @key(fields: "id") {
          id: ID!
          foo: String!
        }
      `,
      serviceName: 'foo',
      serviceUrl: 'http://example.com/foo',
      expect: 'latest-composable',
    });

    // contains a non-shareable field
    await cli.publish({
      sdl: /* GraphQL */ `
        extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

        type Query {
          bar: String
        }

        type User @key(fields: "id") {
          id: ID!
          foo: String!
        }
      `,
      serviceName: 'bar',
      serviceUrl: 'http://example.com/bar',
      expect: 'latest',
    });

    const supergraph = tmpFile('graphql');
    const cmd = cli.dev({
      remote: true,
      services: [
        {
          name: 'baz',
          url: 'http://localhost/baz',
          sdl: /* GraphQL */ `
            extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

            type Query {
              baz: String
            }

            type User @key(fields: "id") {
              id: ID!
              baz: String!
            }
          `,
        },
      ],
      write: supergraph.filepath,
    });

    await expect(cmd).resolves.toMatch(supergraph.filepath);
    const content = await supergraph.read();
    expect(content).not.toMatch('http://localhost/bar');
    expect(content).toMatch('http://localhost/baz');
  });

  test('uses latest version when requested', async () => {
    const { createOrg } = await initSeed().createOwner();
    const { createProject, setFeatureFlag } = await createOrg();
    const { createTargetAccessToken, setNativeFederation } = await createProject(
      ProjectType.Federation,
    );
    const { secret } = await createTargetAccessToken({});
    const cli = createCLI({ readwrite: secret, readonly: secret });

    await cli.publish({
      sdl: /* GraphQL */ `
        extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

        type Query {
          foo: String
        }

        type User @key(fields: "id") {
          id: ID!
          foo: String!
        }
      `,
      serviceName: 'foo',
      serviceUrl: 'http://example.com/foo',
      expect: 'latest-composable',
    });

    // contains a non-shareable field
    await cli.publish({
      sdl: /* GraphQL */ `
        extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

        type Query {
          bar: String
        }

        type User @key(fields: "id") {
          id: ID!
          foo: String!
        }
      `,
      serviceName: 'bar',
      serviceUrl: 'http://example.com/bar',
      expect: 'latest',
    });

    const supergraph = tmpFile('graphql');
    const cmd = cli.dev({
      remote: true,
      useLatestVersion: true,
      services: [
        {
          name: 'baz',
          url: 'http://localhost/baz',
          sdl: /* GraphQL */ `
            extend schema @link(url: "https://specs.apollo.dev/federation/v2.3", import: ["@key"])

            type Query {
              baz: String
            }

            type User @key(fields: "id") {
              id: ID!
              baz: String!
            }
          `,
        },
      ],
      write: supergraph.filepath,
    });

    // The command should fail because the latest version contains a non-shareable field and we don't override the corrupted subgraph
    await expect(cmd).rejects.toThrowError('Non-shareable field');
  });

  test.concurrent(
    'subgraph introspection via `Query._service` succeeds when graphql introspection is disabled',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: true,
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql-federation-no-introspection',
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).resolves.toContain('Composition successful');
    },
  );

  test.concurrent(
    'subgraph introspection fails when target is not a subgraph',
    async ({ expect }) => {
      const server = await createHTTPGraphQLServer();
      const { createOrg } = await initSeed().createOwner();
      const { createProject } = await createOrg();
      const { createTargetAccessToken } = await createProject(ProjectType.Federation);
      const { secret } = await createTargetAccessToken({});
      const cli = createCLI({ readwrite: secret, readonly: secret });

      const supergraph = tmpFile('graphql');
      const cmd = cli.dev({
        remote: true,
        services: [
          {
            name: 'bar',
            url: server.url + '/graphql',
          },
        ],
        write: supergraph.filepath,
      });

      await expect(cmd).rejects.toThrow(
        `The provided service URL does not point to a valid Federation subgraph.`,
      );
      // make sure correct error  code is being thrown
      await expect(cmd).rejects.toThrow('Cannot query field "_service" on type "Query"');
      await expect(cmd).rejects.toThrow('[121]');
    },
  );
});
