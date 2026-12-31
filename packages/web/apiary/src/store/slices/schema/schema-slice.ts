import { buildClientSchema, getIntrospectionQuery, type IntrospectionQuery } from 'graphql';
import {
  parseEnvironment,
  withEnvironment,
  withEnvironmentDeep,
} from '../../execution/environment';
import { sentHeaders } from '../../execution/sent-headers';
import type { AppSliceCreator } from '../../store/types';
import type { SchemaSlice } from './types';

export const createSchemaSlice: AppSliceCreator<SchemaSlice> = (set, get) => {
  // Bumped per connect, so an older introspection that resolves late cannot
  // overwrite the schema for a newer endpoint.
  let latest = 0;

  return {
    schema: undefined,
    schemaStatus: 'idle',
    schemaError: undefined,

    setSchema: schema => {
      // An introspection still on its way would otherwise replace what the host just gave.
      latest++;
      set({ schema, schemaStatus: schema ? 'connected' : 'idle', schemaError: undefined });
    },

    abandonConnect: () => {
      latest++;
      set(state => (state.schemaStatus === 'connecting' ? { schemaStatus: 'idle' } : {}));
    },

    connect: async () => {
      const call = ++latest;
      const { endpoint, environment, getTransport } = get();
      const values = parseEnvironment(environment);
      set({ schemaStatus: 'connecting', schemaError: undefined });

      try {
        // The host's transport and the same env values as a run. It has to reach the endpoint: not
        // the mock, and not the schema it is about to replace.
        const transport = getTransport({
          endpoint: withEnvironment(endpoint, values),
          headers: withEnvironmentDeep(sentHeaders(get()), values),
          mock: false,
          schema: undefined,
        });

        // Introspection returns a single result; drain the iterable and keep the
        // last value so incremental transports would still resolve correctly.
        let result;
        for await (const value of transport.execute({
          query: getIntrospectionQuery(),
        })) {
          result = value;
        }

        if (!result) throw new Error('No response from endpoint.');
        if (result.errors?.length) {
          throw new Error(
            result.errors
              .map(error =>
                error instanceof Error
                  ? error.message
                  : ((error as { message?: string }).message ?? String(error)),
              )
              .join('; '),
          );
        }

        if (call !== latest) return;

        const data = result.data as IntrospectionQuery | undefined;
        if (!data?.__schema) throw new Error('Introspection returned no schema.');

        set({ schema: buildClientSchema(data), schemaStatus: 'connected' });
      } catch (error) {
        if (call !== latest) return;
        // Network and CORS failures surface here.
        set({
          schemaStatus: 'error',
          schemaError: error instanceof Error ? error.message : String(error),
        });
      }
    },
  };
};
