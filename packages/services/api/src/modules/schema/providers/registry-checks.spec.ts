import 'reflect-metadata';
import { describe, expect, test } from 'vitest';
import type { DangerousChangeType } from '@hive/api/__generated__/types';
import type { OperationsReader } from '../../operations/providers/operations-reader';
import type { SchemaPolicyProvider } from '../../policy/providers/schema-policy.provider';
import { NoopLogger } from '../../shared/providers/logger';
import type { CompositionOrchestrator } from './orchestrator/composition-orchestrator';
import { RegistryChecks, type GetAffectedAppDeployments } from './registry-checks';
import { SchemaDiffScheduler, SchemaDiffWorkerConfig } from './schema-diff-scheduler';
import { SchemaHelper } from './schema-helper';

type Operation = { hash: string; name: string; client: string; coordinates: string[] };

/**
 * A registry whose usage data is the given request count per schema coordinate, and whose top
 * operations and clients are the given operations that use the coordinate.
 */
function createRegistryChecks(usage: Record<string, number>, operations: Operation[] = []) {
  type Lookup = { schemaCoordinate: string; withoutCoordinate?: string | null };
  const using = ({ schemaCoordinate, withoutCoordinate }: Lookup) =>
    operations.filter(
      operation =>
        operation.coordinates.includes(schemaCoordinate) &&
        !(withoutCoordinate && operation.coordinates.includes(withoutCoordinate)),
    );
  const operationsReader = {
    countCoordinate: async ({ schemaCoordinate }: { schemaCoordinate: string }) => ({
      [schemaCoordinate]: usage[schemaCoordinate] ?? 0,
    }),
    getTopClientsForSchemaCoordinate: async (lookup: Lookup) =>
      using(lookup).map(operation => ({ name: operation.client, count: 1 })),
    getTopOperationsForSchemaCoordinate: async (lookup: Lookup) =>
      using(lookup).map(operation => ({ hash: operation.hash, name: operation.name, count: 1 })),
    countCoordinatePerTarget: async () => [],
    getOperationCountsPerTarget: async () => [],
  };
  const logger = new NoopLogger();

  return new RegistryChecks(
    new SchemaHelper(),
    {} as unknown as SchemaPolicyProvider,
    new SchemaDiffScheduler(
      logger,
      new SchemaDiffWorkerConfig({ workerCount: 0, maxOldGenerationSizeMb: 0, timeoutMs: 0 }),
    ),
    logger,
    operationsReader as unknown as OperationsReader,
    {} as unknown as CompositionOrchestrator,
  );
}

/**
 * Active app deployments keyed by the schema coordinate their documents use, or by
 * `<coordinate> without <provided coordinate>` for documents that use the first but not the second.
 */
function activeAppDeployments(byCoordinate: Record<string, string[]>): GetAffectedAppDeployments {
  return async ({ schemaCoordinates, withoutCoordinates }) => {
    const result: Awaited<ReturnType<GetAffectedAppDeployments>> = new Map();
    const lookups = [
      ...schemaCoordinates.map(coordinate => [coordinate, coordinate] as const),
      ...withoutCoordinates.map(
        lookup => [lookup.without, `${lookup.coordinate} without ${lookup.without}`] as const,
      ),
    ];
    // Lookups sharing a `without` coordinate are one result, as the ClickHouse query returns them.
    for (const [key, documentsUsing] of lookups) {
      for (const name of byCoordinate[documentsUsing] ?? []) {
        result.set(key, [
          ...(result.get(key) ?? []),
          {
            id: 'b1b3a0e2-6a1c-4d0e-9d3f-2f6f0c1a9e11',
            name,
            version: '1.0.0',
            createdAt: '2026-11-01T00:00:00.000Z',
            activatedAt: '2026-11-01T00:00:00.000Z',
            retiredAt: null,
            affectedOperations: [{ hash: 'users-hash', name: 'Users' }],
          },
        ]);
      }
    }
    return result;
  };
}

const existingSdl = /* GraphQL */ `
  type Query {
    users(limit: Int): [String]
  }
`;

const withDefaultedArgument = /* GraphQL */ `
  type Query {
    users(limit: Int, region: String = "eu"): [String]
  }
`;

const withInputType = (field: string) => /* GraphQL */ `
  type Query {
    users(filter: UserFilter): [String]
  }

  input UserFilter {
    name: String
    ${field}
  }
`;

const withEnumValues = (values: string) => /* GraphQL */ `
  type Query {
    role: Role
  }

  enum Role {
    ${values}
  }
`;

const withRequiredArgument = /* GraphQL */ `
  type Query {
    users(limit: Int, region: String!): [String]
  }
`;

/** Diffs with conditional breaking changes on, failing the given dangerous change types. */
function diff(
  checks: RegistryChecks,
  args: {
    existingSdl?: string;
    incomingSdl: string;
    failDangerousChangeTypes?: DangerousChangeType[];
    getAffectedAppDeployments?: GetAffectedAppDeployments;
    requestCountThreshold?: number;
  },
) {
  return checks.diff({
    existingSdl: args.existingSdl ?? existingSdl,
    incomingSdl: args.incomingSdl,
    includeUrlChanges: false,
    filterOutFederationChanges: false,
    approvedChanges: null,
    conditionalBreakingChangeConfig: {
      period: { from: new Date('2026-11-01T00:00:00Z'), to: new Date('2026-11-13T00:00:00Z') },
      requestCountThreshold: args.requestCountThreshold ?? 1,
      targetIds: ['target-id'],
      excludedClientNames: null,
      excludedAppDeploymentNames: null,
    },
    failDiffOnDangerousChange: (args.failDangerousChangeTypes?.length ?? 0) > 0,
    failAllDangerousChanges: false,
    failDangerousChangeTypes: args.failDangerousChangeTypes ?? [],
    filterNestedChanges: true,
    getAffectedAppDeployments: args.getAffectedAppDeployments ?? null,
  });
}

describe('RegistryChecks.diff', () => {
  describe('dangerous change the target fails on', () => {
    test('passes as safe based on usage when no operation requests the field', async () => {
      const result = await diff(createRegistryChecks({}), {
        incomingSdl: withDefaultedArgument,
        failDangerousChangeTypes: ['FIELD_ARGUMENT_ADDED'],
      });

      expect(result).toMatchObject({
        status: 'completed',
        result: {
          breaking: [{ type: 'FIELD_ARGUMENT_ADDED', isSafeBasedOnUsage: true }],
          safe: null,
        },
      });

      await expect(
        diff(createRegistryChecks({}), {
          existingSdl: withInputType(''),
          incomingSdl: withInputType('region: String = "eu"'),
          failDangerousChangeTypes: ['INPUT_FIELD_ADDED'],
        }),
      ).resolves.toMatchObject({
        status: 'completed',
        result: { breaking: [{ type: 'INPUT_FIELD_ADDED', isSafeBasedOnUsage: true }] },
      });

      await expect(
        diff(createRegistryChecks({}), {
          existingSdl: withEnumValues('USER'),
          incomingSdl: withEnumValues('USER ADMIN'),
          failDangerousChangeTypes: ['ENUM_VALUE_ADDED'],
        }),
      ).resolves.toMatchObject({
        status: 'completed',
        result: { breaking: [{ type: 'ENUM_VALUE_ADDED', isSafeBasedOnUsage: true }] },
      });
    });

    test('fails when operations request the field', async () => {
      const result = await diff(createRegistryChecks({ 'Query.users': 10 }), {
        incomingSdl: withDefaultedArgument,
        failDangerousChangeTypes: ['FIELD_ARGUMENT_ADDED'],
      });

      expect(result).toMatchObject({
        status: 'failed',
        reason: {
          breaking: [{ type: 'FIELD_ARGUMENT_ADDED', isSafeBasedOnUsage: false }],
        },
      });

      await expect(
        diff(createRegistryChecks({ UserFilter: 10 }), {
          existingSdl: withInputType(''),
          incomingSdl: withInputType('region: String = "eu"'),
          failDangerousChangeTypes: ['INPUT_FIELD_ADDED'],
        }),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: { breaking: [{ type: 'INPUT_FIELD_ADDED', isSafeBasedOnUsage: false }] },
      });

      await expect(
        diff(createRegistryChecks({ Role: 10 }), {
          existingSdl: withEnumValues('USER'),
          incomingSdl: withEnumValues('USER ADMIN'),
          failDangerousChangeTypes: ['ENUM_VALUE_ADDED'],
        }),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: { breaking: [{ type: 'ENUM_VALUE_ADDED', isSafeBasedOnUsage: false }] },
      });
    });

    test('fails when an active app deployment uses the field and no operation requests it', async () => {
      const result = await diff(createRegistryChecks({}), {
        incomingSdl: withDefaultedArgument,
        failDangerousChangeTypes: ['FIELD_ARGUMENT_ADDED'],
        getAffectedAppDeployments: activeAppDeployments({ 'Query.users': ['web-app'] }),
      });

      expect(result).toMatchObject({
        status: 'failed',
        reason: {
          breaking: [
            {
              type: 'FIELD_ARGUMENT_ADDED',
              isSafeBasedOnUsage: false,
              affectedAppDeployments: [{ name: 'web-app' }],
            },
          ],
        },
      });
    });

    test('fails regardless of usage when usage is not recorded for its coordinate', async () => {
      const result = await diff(createRegistryChecks({}), {
        existingSdl: /* GraphQL */ `
          type Query {
            search: SearchResult
          }

          union SearchResult = Image

          type Image {
            url: String
          }

          type Video {
            src: String
          }
        `,
        incomingSdl: /* GraphQL */ `
          type Query {
            search: SearchResult
          }

          union SearchResult = Image | Video

          type Image {
            url: String
          }

          type Video {
            src: String
          }
        `,
        failDangerousChangeTypes: ['UNION_MEMBER_ADDED'],
      });

      expect(result).toMatchObject({
        status: 'failed',
        reason: {
          breaking: [{ type: 'UNION_MEMBER_ADDED', isSafeBasedOnUsage: false }],
        },
      });
    });

    test('stays a safe change when the target does not fail on it', async () => {
      const result = await diff(createRegistryChecks({}), {
        incomingSdl: withDefaultedArgument,
      });

      expect(result).toMatchObject({
        status: 'completed',
        result: {
          breaking: null,
          safe: [{ type: 'FIELD_ARGUMENT_ADDED', isSafeBasedOnUsage: false }],
        },
      });
    });
  });

  describe('required argument added to an existing field', () => {
    test('fails when operations request the field', async () => {
      const result = await diff(createRegistryChecks({ 'Query.users': 10 }), {
        incomingSdl: withRequiredArgument,
      });

      expect(result).toMatchObject({
        status: 'failed',
        reason: {
          breaking: [{ type: 'FIELD_ARGUMENT_ADDED', isSafeBasedOnUsage: false }],
        },
      });
    });

    test('passes as safe based on usage when no operation requests the field', async () => {
      const result = await diff(createRegistryChecks({}), {
        incomingSdl: withRequiredArgument,
      });

      expect(result).toMatchObject({
        status: 'completed',
        result: {
          breaking: [{ type: 'FIELD_ARGUMENT_ADDED', isSafeBasedOnUsage: true }],
          safe: null,
        },
      });
    });
  });

  describe('argument or input field made required', () => {
    const sdl = (note: string, channel: string) => /* GraphQL */ `
      type Query {
        createOrder(input: CreateOrderInput, channel: ${channel}): String
      }

      input CreateOrderInput {
        quantity: Int!
        note: ${note}
      }
    `;
    const existingSdl = sdl('String', 'String');

    test('fails when its type changes with a default value and the requests that pass it reach the threshold', async () => {
      await expect(
        diff(createRegistryChecks({ 'CreateOrderInput.note': 5 }), {
          existingSdl: sdl('String = "x"', 'String'),
          incomingSdl: sdl('Int! = 1', 'String'),
        }),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: {
          breaking: [{ type: 'INPUT_FIELD_TYPE_CHANGED', isSafeBasedOnUsage: false }],
        },
      });
    });

    test('counts only the requests that omit it when a provided value stays valid for the new type', async () => {
      const everyRequestProvidesIt = { CreateOrderInput: 10, 'CreateOrderInput.note!': 10 };

      await expect(
        diff(createRegistryChecks(everyRequestProvidesIt), {
          existingSdl: sdl('[String!]', 'String'),
          incomingSdl: sdl('[String]!', 'String'),
        }),
      ).resolves.toMatchObject({
        status: 'completed',
        result: {
          breaking: [{ type: 'INPUT_FIELD_TYPE_CHANGED', isSafeBasedOnUsage: true }],
        },
      });

      await expect(
        diff(createRegistryChecks(everyRequestProvidesIt), {
          existingSdl: sdl('[String]', 'String'),
          incomingSdl: sdl('[String!]!', 'String'),
        }),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: {
          breaking: [{ type: 'INPUT_FIELD_TYPE_CHANGED', isSafeBasedOnUsage: false }],
        },
      });
    });

    test('fails when the requests that omit it, or pass null when it has a default value, reach the threshold', async () => {
      await expect(
        diff(
          createRegistryChecks({ CreateOrderInput: 15, 'CreateOrderInput.note!': 5 }, [
            {
              hash: 'with-note',
              name: 'WithNote',
              client: 'web',
              coordinates: ['CreateOrderInput', 'CreateOrderInput.note!'],
            },
            {
              hash: 'without-note',
              name: 'WithoutNote',
              client: 'ios',
              coordinates: ['CreateOrderInput'],
            },
          ]),
          { existingSdl, incomingSdl: sdl('String!', 'String') },
        ),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: {
          breaking: [
            {
              type: 'INPUT_FIELD_TYPE_CHANGED',
              isSafeBasedOnUsage: false,
              usageStatistics: {
                topAffectedOperations: [{ hash: 'without-note' }],
                topAffectedClients: [{ name: 'ios' }],
              },
            },
          ],
        },
      });

      await expect(
        diff(
          createRegistryChecks({
            CreateOrderInput: 15,
            'CreateOrderInput.note': 5,
            'CreateOrderInput.note!': 5,
          }),
          {
            existingSdl: sdl('String = "x"', 'String'),
            incomingSdl: sdl('String! = "x"', 'String'),
          },
        ),
      ).resolves.toMatchObject({
        status: 'completed',
        result: {
          breaking: [{ type: 'INPUT_FIELD_TYPE_CHANGED', isSafeBasedOnUsage: true }],
        },
      });

      await expect(
        diff(
          createRegistryChecks(
            {
              'Query.createOrder': 15,
              'Query.createOrder.channel': 5,
              'Query.createOrder.channel!': 3,
            },
            [
              {
                hash: 'without-channel',
                name: 'WithoutChannel',
                client: 'web',
                coordinates: ['Query.createOrder'],
              },
              {
                hash: 'null-channel',
                name: 'NullChannel',
                client: 'ios',
                coordinates: ['Query.createOrder', 'Query.createOrder.channel'],
              },
              {
                hash: 'with-channel',
                name: 'WithChannel',
                client: 'android',
                coordinates: [
                  'Query.createOrder',
                  'Query.createOrder.channel',
                  'Query.createOrder.channel!',
                ],
              },
            ],
          ),
          {
            existingSdl: sdl('String', 'String = "web"'),
            incomingSdl: sdl('String', 'String! = "web"'),
          },
        ),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: {
          breaking: [
            {
              type: 'FIELD_ARGUMENT_TYPE_CHANGED',
              isSafeBasedOnUsage: false,
              usageStatistics: { topAffectedOperations: [{ hash: 'null-channel' }] },
            },
          ],
        },
      });

      await expect(
        diff(createRegistryChecks({}), {
          existingSdl,
          incomingSdl: sdl('String!', 'String'),
          getAffectedAppDeployments: activeAppDeployments({
            'CreateOrderInput without CreateOrderInput.note!': ['web-app'],
            // Uploaded before documents recorded types: it carries the input field, not its type.
            'CreateOrderInput.note without CreateOrderInput.note!': ['old-app'],
          }),
        }),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: {
          breaking: [
            {
              type: 'INPUT_FIELD_TYPE_CHANGED',
              isSafeBasedOnUsage: false,
              affectedAppDeployments: [{ name: 'web-app' }, { name: 'old-app' }],
            },
          ],
        },
      });

      await expect(
        diff(
          createRegistryChecks({
            CreateOrderInput: 10,
            'CreateOrderInput.note!': 10,
            'Query.createOrder': 10,
            'Query.createOrder.channel!': 10,
          }),
          {
            existingSdl,
            incomingSdl: sdl('Int!', 'Int!'),
            getAffectedAppDeployments: activeAppDeployments({
              CreateOrderInput: ['web-app'],
              'CreateOrderInput.note without CreateOrderInput': ['old-app'],
            }),
          },
        ),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: {
          breaking: expect.arrayContaining([
            expect.objectContaining({
              type: 'INPUT_FIELD_TYPE_CHANGED',
              isSafeBasedOnUsage: false,
              affectedAppDeployments: [
                expect.objectContaining({ name: 'web-app' }),
                expect.objectContaining({ name: 'old-app' }),
              ],
            }),
            expect.objectContaining({
              type: 'FIELD_ARGUMENT_TYPE_CHANGED',
              isSafeBasedOnUsage: false,
            }),
          ]),
        },
      });
    });

    test('passes when the requests that omit it stay under the threshold', async () => {
      await expect(
        diff(createRegistryChecks({ CreateOrderInput: 1000, 'CreateOrderInput.note!': 950 }), {
          existingSdl,
          incomingSdl: sdl('String!', 'String'),
          requestCountThreshold: 100,
        }),
      ).resolves.toMatchObject({
        status: 'completed',
        result: {
          breaking: [{ type: 'INPUT_FIELD_TYPE_CHANGED', isSafeBasedOnUsage: true }],
        },
      });
    });
  });

  describe('union member removed', () => {
    const sdl = (members: string) => /* GraphQL */ `
      type Query {
        search: SearchResult
      }

      union SearchResult = ${members}

      type Image {
        url: String
      }

      type Video {
        src: String
      }
    `;

    test('fails when operations use the removed member through fragments', async () => {
      await expect(
        diff(createRegistryChecks({ Video: 10 }), {
          existingSdl: sdl('Image | Video'),
          incomingSdl: sdl('Image'),
        }),
      ).resolves.toMatchObject({
        status: 'failed',
        reason: { breaking: [{ type: 'UNION_MEMBER_REMOVED', isSafeBasedOnUsage: false }] },
      });
    });
  });
});
