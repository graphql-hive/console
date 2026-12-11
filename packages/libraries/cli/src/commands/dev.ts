import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { composeServices, type CompositionResult } from '@graphql-hive/federation-composition-wasm';
import { Flags } from '@oclif/core';
import Command from '../base-command';
import { graphql } from '../gql';
import * as GraphQLSchema from '../gql/graphql';
import { graphqlEndpoint } from '../helpers/config';
import {
  APIError,
  HiveCLIError,
  IntrospectionError,
  InvalidCompositionResultError,
  InvalidTargetError,
  LocalCompositionError,
  MissingArgumentsError,
  MissingEndpointError,
  MissingRegistryTokenError,
  RemoteCompositionError,
  ServiceAndUrlLengthMismatch,
  UnexpectedError,
} from '../helpers/errors';
import { loadSchema, loadSchemaSdl } from '../helpers/schema';
import * as TargetInput from '../helpers/target-input';

const CLI_SchemaComposeMutation = graphql(/* GraphQL */ `
  mutation CLI_SchemaComposeMutation($input: SchemaComposeInput!) {
    schemaCompose(input: $input) {
      __typename
      ... on SchemaComposeSuccess {
        valid
        compositionResult {
          supergraphSdl
          errors {
            ...RenderErrors_SchemaErrorConnectionFragment
          }
        }
      }
      ... on SchemaComposeError {
        message
      }
    }
  }
`);

type ServiceName = string;
type Sdl = string;

type ServiceInput = {
  name: ServiceName;
  url: string;
  sdl?: string;
  headers: Record<string, string>;
};

type Service = {
  name: ServiceName;
  url: string;
  sdl: Sdl;
};

type ServiceWithSource = {
  name: ServiceName;
  url: string;
  sdl: Sdl;
  input:
    | {
        kind: 'file';
        path: string;
      }
    | {
        kind: 'url';
        url: string;
      };
};

/** Mirrors oclif's `ParsingToken` (not re-exported from `@oclif/core`'s public types). */
type CLIParsingToken =
  | { type: 'arg'; arg: string; input: string }
  | { type: 'flag'; flag: string; input: string };

/** Parse `key:value` header strings into a record. On duplicate keys, the last one wins. */
const parseHeaders = (list: string[]): Record<string, string> =>
  list.reduce(
    (acc, header) => {
      const [key, ...values] = header.split(':');

      return {
        ...acc,
        [key]: values.join(':'),
      };
    },
    {} as Record<string, string>,
  );

/**
 * Segment raw `--header` occurrences by their position relative to `--service`:
 * headers before the first `--service` are global; headers after a `--service` are
 * scoped to that service (until the next `--service`, or the end of the arguments).
 *
 * Relies on oclif emitting one ordered token per `--service` occurrence, so the nth
 * `--service` token lines up with `flags.service[n]` (and thus `perService[n]`).
 */
const segmentHeadersByService = (
  raw: readonly CLIParsingToken[],
  serviceCount: number,
): { global: string[]; perService: string[][] } => {
  const global: string[] = [];
  const perService: string[][] = Array.from({ length: serviceCount }, () => []);

  let currentServiceIndex = -1;
  for (const token of raw) {
    if (token.type !== 'flag') {
      continue;
    }
    if (token.flag === 'service') {
      currentServiceIndex++;
    } else if (token.flag === 'header') {
      if (currentServiceIndex === -1) {
        global.push(token.input);
      } else {
        perService[currentServiceIndex].push(token.input);
      }
    }
  }

  return { global, perService };
};

export default class Dev extends Command<typeof Dev> {
  static description = [
    'Develop and compose Supergraph with your local services.',
    'Only available for Federation projects.',
    '',
    'Two modes are available:',
    " 1. Local mode (default): Compose provided services locally. (Uses Hive's native Federation v2 composition)",
    ' 2. Remote mode: Perform composition remotely (according to project settings) using all services registered in the registry.',
  ].join('\n');
  static flags = {
    'registry.endpoint': Flags.string({
      description: 'registry endpoint',
      dependsOn: ['remote'],
    }),
    /** @deprecated */
    registry: Flags.string({
      description: 'registry address (deprecated in favor of --registry.endpoint)',
      deprecated: {
        message: 'use --registry.endpoint instead',
        version: '0.21.0',
      },
      dependsOn: ['remote'],
    }),
    'registry.accessToken': Flags.string({
      description: 'registry access token',
      dependsOn: ['remote'],
    }),
    /** @deprecated */
    token: Flags.string({
      description: 'api token (deprecated in favor of --registry.accessToken)',
      deprecated: {
        message: 'use --registry.accessToken instead',
        version: '0.21.0',
      },
      dependsOn: ['remote'],
    }),
    service: Flags.string({
      description: 'Service name',
      required: true,
      multiple: true,
      helpValue: '<string>',
    }),
    url: Flags.string({
      description: 'Service url',
      required: true,
      multiple: true,
      helpValue: '<address>',
      dependsOn: ['service'],
    }),
    schema: Flags.string({
      description: 'Service sdl. If not provided, will be introspected from the service',
      multiple: true,
      helpValue: '<filepath>',
      dependsOn: ['service'],
    }),
    header: Flags.string({
      aliases: ['H'],
      description:
        'HTTP header to add to a subgraph introspection request (in key:value format).' +
        ' A --header before any --service applies to all services (global).' +
        ' A --header placed after a --service applies only to that service, until the next' +
        ' --service is encountered, and overrides a global header of the same name for that' +
        ' service. This includes headers placed after the LAST --service: they scope only to' +
        ' that final service, not to all services.',
      multiple: true,
    }),
    watch: Flags.boolean({
      description: 'Watch mode',
      default: false,
    }),
    watchInterval: Flags.integer({
      description: 'Watch interval in milliseconds',
      default: 1000,
    }),
    write: Flags.string({
      description: 'Where to save the supergraph schema file',
      default: 'supergraph.graphql',
    }),
    remote: Flags.boolean({
      // TODO: improve description
      description: 'Compose provided services remotely',
      default: false,
    }),
    unstable__forceLatest: Flags.boolean({
      hidden: true,
      description:
        'Force the command to use the latest version of the CLI, not the latest composable version.',
      default: false,
      dependsOn: ['remote'],
    }),
    target: Flags.string({
      description:
        'The target to use for composition (slug or ID).' +
        ' This can either be a slug following the format "$organizationSlug/$projectSlug/$targetSlug" (e.g "the-guild/graphql-hive/staging")' +
        ' or an UUID (e.g. "a0f4c605-6541-4350-8cfe-b31f21a4bf80").',
    }),
  };

  async run() {
    const { flags, raw } = await this.parse(Dev);

    const { unstable__forceLatest } = flags;

    if (flags.service.length !== flags.url.length) {
      throw new ServiceAndUrlLengthMismatch(flags.service, flags.url);
    }

    const { global: globalHeaderList, perService: perServiceHeaderLists } = segmentHeadersByService(
      raw,
      flags.service.length,
    );
    const globalHeaders = parseHeaders(globalHeaderList);

    const isRemote = flags.remote === true;

    const serviceInputs = flags.service.map((name, i) => {
      const url = flags.url[i];
      const sdl = flags.schema ? flags.schema[i] : undefined;
      const headers = { ...globalHeaders, ...parseHeaders(perServiceHeaderLists[i]) };

      return {
        name,
        url,
        sdl,
        headers,
      };
    });

    let target: GraphQLSchema.TargetReferenceInput | null = null;
    if (flags.target) {
      const result = TargetInput.parse(flags.target);
      if (result.type === 'error') {
        throw new InvalidTargetError();
      }
      target = result.data;
    }

    if (flags.watch === true) {
      if (isRemote) {
        let registry: string, token: string;
        try {
          registry = this.ensure({
            key: 'registry.endpoint',
            legacyFlagName: 'registry',
            args: flags,
            defaultValue: graphqlEndpoint,
            env: 'HIVE_REGISTRY',
            description: Dev.flags['registry.endpoint'].description!,
          });
        } catch (e) {
          throw e instanceof MissingArgumentsError ? new MissingEndpointError() : e;
        }
        try {
          token = this.ensure({
            key: 'registry.accessToken',
            legacyFlagName: 'token',
            args: flags,
            env: 'HIVE_TOKEN',
            description: Dev.flags['registry.accessToken'].description!,
          });
        } catch (e) {
          throw e instanceof MissingArgumentsError ? new MissingRegistryTokenError() : e;
        }

        await this.watch(flags.watchInterval, serviceInputs, services =>
          this.compose({
            services,
            registry,
            token,
            write: flags.write,
            unstable__forceLatest,
            target,
            onError: error => {
              // watch mode should not exit. Log instead.
              this.logFailure(error.message);
            },
          }),
        );

        return;
      }

      await this.watch(flags.watchInterval, serviceInputs, services =>
        this.composeLocally({
          services,
          write: flags.write,
          onError: error => {
            // watch mode should not exit. Log instead.
            this.logFailure(error.message);
          },
        }),
      );
      return;
    }

    const services = await this.resolveServices(serviceInputs);

    if (isRemote) {
      let registry: string, token: string;
      try {
        registry = this.ensure({
          key: 'registry.endpoint',
          legacyFlagName: 'registry',
          args: flags,
          defaultValue: graphqlEndpoint,
          env: 'HIVE_REGISTRY',
          description: Dev.flags['registry.endpoint'].description!,
        });
      } catch (e) {
        throw e instanceof MissingArgumentsError ? new MissingEndpointError() : e;
      }
      try {
        token = this.ensure({
          key: 'registry.accessToken',
          legacyFlagName: 'token',
          args: flags,
          env: 'HIVE_TOKEN',
          description: Dev.flags['registry.accessToken'].description!,
        });
      } catch (e) {
        throw e instanceof MissingArgumentsError ? new MissingRegistryTokenError() : e;
      }

      return this.compose({
        services,
        registry,
        token,
        write: flags.write,
        unstable__forceLatest,
        target,
        onError: error => {
          throw error;
        },
      });
    }

    return this.composeLocally({
      services,
      write: flags.write,
      onError: error => {
        throw error;
      },
    });
  }

  private async composeLocally(input: {
    services: Array<{
      name: string;
      url: string;
      sdl: string;
    }>;
    write: string;
    onError: (error: HiveCLIError) => void | never;
  }) {
    let compositionResult: CompositionResult;
    try {
      // The same WebAssembly build of the Rust composition as the schema service.
      compositionResult = composeServices(
        input.services.map(service => ({
          name: service.name,
          url: service.url,
          sdl: service.sdl,
        })),
      );
    } catch (error) {
      // Throws for SDL that does not parse, and for a panic of the composition.
      input.onError(new UnexpectedError(error));
      return;
    }

    let supergraphSdl: string;
    try {
      if (compositionResult.errors) {
        input.onError(new LocalCompositionError(compositionResult));
        return;
      }
      supergraphSdl = compositionResult.supergraphSdl;
    } finally {
      // Frees the WebAssembly memory now instead of whenever a GC collects the result.
      compositionResult.dispose();
    }

    this.logSuccess('Composition successful');
    this.log(`Saving supergraph schema to ${input.write}`);
    await writeFile(resolve(process.cwd(), input.write), supergraphSdl, 'utf-8');
  }

  private async compose(input: {
    services: Array<{
      name: string;
      url: string;
      sdl: string;
    }>;
    registry: string;
    token: string;
    write: string;
    unstable__forceLatest: boolean;
    target: GraphQLSchema.TargetReferenceInput | null;
    onError: (error: HiveCLIError) => void | never;
  }) {
    const result = await this.registryApi(input.registry, input.token).request({
      operation: CLI_SchemaComposeMutation,
      variables: {
        input: {
          useLatestComposableVersion: !input.unstable__forceLatest,
          services: input.services.map(service => ({
            name: service.name,
            url: service.url,
            sdl: service.sdl,
          })),
          target: input.target,
        },
      },
    });

    if (result.schemaCompose.__typename === 'SchemaComposeError') {
      input.onError(new APIError(result.schemaCompose.message));
      return;
    }

    const { valid, compositionResult } = result.schemaCompose;

    if (!valid) {
      // @note: Can this actually be invalid without any errors?
      if (compositionResult.errors) {
        input.onError(new RemoteCompositionError(compositionResult.errors));
        return;
      }

      input.onError(new InvalidCompositionResultError(compositionResult.supergraphSdl));
      return;
    }

    if (typeof compositionResult.supergraphSdl !== 'string') {
      input.onError(new InvalidCompositionResultError(compositionResult.supergraphSdl));
      return;
    }

    this.logSuccess('Composition successful');
    this.log(`Saving supergraph schema to ${input.write}`);
    try {
      await writeFile(
        resolve(process.cwd(), input.write),
        compositionResult.supergraphSdl,
        'utf-8',
      );
    } catch (e) {
      input.onError(new UnexpectedError(e));
    }
  }

  private async watch(
    watchInterval: number,
    serviceInputs: ServiceInput[],
    compose: (services: Service[]) => Promise<void>,
  ) {
    this.logInfo('Watch mode enabled');

    let services: ServiceWithSource[];
    try {
      services = await this.resolveServices(serviceInputs);
      await compose(services);
    } catch (e) {
      throw e instanceof HiveCLIError ? e : new UnexpectedError(e);
    }

    this.logInfo('Watching for changes');

    let resolveWatchMode: () => void;

    const watchPromise = new Promise<void>(resolve => {
      resolveWatchMode = resolve;
    });

    let timeoutId: ReturnType<typeof setTimeout>;
    const watch = async () => {
      try {
        const newServices = await this.resolveServices(serviceInputs);
        if (
          newServices.some(
            service => services.find(s => s.name === service.name)!.sdl !== service.sdl,
          )
        ) {
          this.logInfo('Detected changes, recomposing');
          await compose(newServices);
          services = newServices;
        }
      } catch (error) {
        this.logFailure(error instanceof HiveCLIError ? error : new UnexpectedError(error));
      }

      timeoutId = setTimeout(watch, watchInterval);
    };

    process.once('SIGINT', () => {
      this.logInfo('Exiting watch mode');
      clearTimeout(timeoutId);
      resolveWatchMode();
    });

    process.once('SIGTERM', () => {
      this.logInfo('Exiting watch mode');
      clearTimeout(timeoutId);
      resolveWatchMode();
    });

    void watch();

    return watchPromise;
  }

  private async resolveServices(services: ServiceInput[]): Promise<Array<ServiceWithSource>> {
    return await Promise.all(
      services.map(async input => {
        if (input.sdl) {
          return {
            name: input.name,
            url: input.url,
            sdl: await this.resolveSdlFromPath(input.sdl),
            input: {
              kind: 'file' as const,
              path: input.sdl,
            },
          };
        }

        return {
          name: input.name,
          url: input.url,
          sdl: await this.resolveSdlFromUrl(input.name, input.url, input.headers),
          input: {
            kind: 'url' as const,
            url: input.url,
          },
        };
      }),
    );
  }

  private async resolveSdlFromPath(path: string) {
    return await loadSchemaSdl(path, {
      httpLoadingIntent: null,
      logger: this.logger,
    });
  }

  private async resolveSdlFromUrl(
    serviceName: string,
    url: string,
    headers: Record<string, string> | undefined,
  ) {
    const sdl = await loadSchema('only-federation-introspection', url, {
      logger: this.logger,
      headers,
    }).catch(err => {
      this.logFailure(err);
      throw err;
    });

    if (!sdl) {
      throw new IntrospectionError(serviceName);
    }

    return sdl;
  }
}
