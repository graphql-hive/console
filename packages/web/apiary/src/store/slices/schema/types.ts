import type { GraphQLSchema } from 'graphql';

export type SchemaStatus = 'idle' | 'connecting' | 'connected' | 'error';

export type SchemaSlice = {
  schema?: GraphQLSchema;
  schemaStatus: SchemaStatus;
  schemaError?: string;
  /** The host's own schema. An introspection that has not come back yet is dropped. */
  setSchema: (schema: GraphQLSchema | undefined) => void;
  /** Drops an introspection that has not come back yet. */
  abandonConnect: () => void;
  /**
   * Introspect the current endpoint (with the current headers) and load the
   * resulting schema. Lets a user point the IDE at their own GraphQL endpoint.
   */
  connect: () => Promise<void>;
};
