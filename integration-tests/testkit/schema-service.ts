import { getServiceHost } from 'testkit/utils';
import type { SchemaBuilderApi, SchemaBuilderApiInput } from '@hive/schema';
import { createTRPCProxyClient, httpLink } from '@trpc/client';

const host =
  process.env['SCHEMA_SERVICE_HOST_OVERRIDE'] ||
  (await getServiceHost('schema', 3002).then(r => `http://${r}`));

const client = createTRPCProxyClient<SchemaBuilderApi>({
  links: [
    httpLink({
      url: host + `/trpc`,
      fetch,
    }),
  ],
});

/** The native Federation v2 compositions of the schema service, to run a suite against each. */
export const nativeCompositions = [
  { name: 'javascript', napi: false },
  { name: 'napi', napi: true },
] as const;

/** A schema service client whose federation compositions use the napi composition or not. */
export function createSchemaServiceClient(args: { napi: boolean }) {
  return {
    composeAndValidate: {
      mutate(input: SchemaBuilderApiInput['composeAndValidate']) {
        return client.composeAndValidate.mutate(
          input.type === 'federation' ? { ...input, napi: args.napi } : input,
        );
      },
    },
  };
}
