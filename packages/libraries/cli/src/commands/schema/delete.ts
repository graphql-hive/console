import { createInterface } from 'node:readline/promises';
import { Args, Errors, Flags } from '@oclif/core';
import Command from '../../base-command';
import { DocumentType, graphql, useFragment } from '../../gql';
import * as GraphQLSchema from '../../gql/graphql';
import { graphqlEndpoint } from '../../helpers/config';
import {
  APIError,
  InvalidTargetError,
  MissingArgumentsError,
  MissingEndpointError,
  MissingRegistryTokenError,
  UnexpectedError,
} from '../../helpers/errors';
import {
  renderChanges,
  RenderChanges_SchemaChanges,
  renderErrors,
  RenderErrors_SchemaErrorConnectionFragment,
} from '../../helpers/schema';
import * as TargetInput from '../../helpers/target-input';

const schemaDeleteMutation = graphql(/* GraphQL */ `
  mutation schemaDelete($input: SchemaDeleteInput!) {
    schemaDelete(input: $input) {
      __typename
      ... on SchemaDeleteSuccess {
        valid
        changes {
          ...RenderChanges_schemaChanges
        }
        errors {
          ...RenderErrors_SchemaErrorConnectionFragment
        }
      }
      ... on SchemaDeleteError {
        valid
        errors {
          ...RenderErrors_SchemaErrorConnectionFragment
        }
      }
      ... on SchemaDeleteRetry {
        reason
      }
    }
  }
`);

export default class SchemaDelete extends Command<typeof SchemaDelete> {
  static description = 'deletes a schema';
  static flags = {
    'registry.endpoint': Flags.string({
      description: 'registry endpoint',
    }),
    /** @deprecated */
    registry: Flags.string({
      description: 'registry address',
      deprecated: {
        message: 'use --registry.accessToken instead',
        version: '0.21.0',
      },
    }),
    'registry.accessToken': Flags.string({
      description: 'registry access token',
    }),
    /** @deprecated */
    token: Flags.string({
      description: 'api token',
      deprecated: {
        message: 'use --registry.accessToken instead',
        version: '0.21.0',
      },
    }),
    dryRun: Flags.boolean({
      description:
        'Does not delete the service, only reports what it would have done. Skips confirmation prompt.',
      default: false,
    }),
    confirm: Flags.boolean({
      description: 'Confirm deletion of the service',
      default: false,
    }),
    target: Flags.string({
      description:
        'The target to which to publish to (slug or ID).' +
        ' This can either be a slug following the format "$organizationSlug/$projectSlug/$targetSlug" (e.g "the-guild/graphql-hive/staging")' +
        ' or an UUID (e.g. "a0f4c605-6541-4350-8cfe-b31f21a4bf80").',
    }),
  };

  static args = {
    service: Args.string({
      name: 'service' as const,
      required: true,
      description: 'name of the service',
      hidden: false,
    }),
  };

  async run() {
    try {
      const { flags, args } = await this.parse(SchemaDelete);

      const service: string = args.service;

      if (!flags.confirm && !flags.dryRun) {
        const confirmed = await confirm(
          `Are you sure you want to delete "${service}" from the registry? (y/n)`,
        );

        if (!confirmed) {
          this.logInfo('Aborting');
          this.exit(0);
        }
      }

      let accessToken: string, endpoint: string;
      try {
        endpoint = this.ensure({
          key: 'registry.endpoint',
          args: flags,
          legacyFlagName: 'registry',
          defaultValue: graphqlEndpoint,
          env: 'HIVE_REGISTRY',
          description: SchemaDelete.flags['registry.endpoint'].description!,
        });
      } catch (e) {
        throw e instanceof MissingArgumentsError ? new MissingEndpointError() : e;
      }
      try {
        accessToken = this.ensure({
          key: 'registry.accessToken',
          args: flags,
          legacyFlagName: 'token',
          env: 'HIVE_TOKEN',
          description: SchemaDelete.flags['registry.accessToken'].description!,
        });
      } catch (e) {
        throw e instanceof MissingArgumentsError ? new MissingRegistryTokenError() : e;
      }

      let target: GraphQLSchema.TargetReferenceInput | null = null;
      if (flags.target) {
        const result = TargetInput.parse(flags.target);
        if (result.type === 'error') {
          throw new InvalidTargetError();
        }
        target = result.data;
      }

      let result: DocumentType<typeof schemaDeleteMutation> | null = null;

      do {
        result = await this.registryApi(endpoint, accessToken).request({
          operation: schemaDeleteMutation,
          variables: {
            input: {
              serviceName: service,
              dryRun: flags.dryRun,
              target,
              supportsRetry: true,
            },
          },
        });

        if (result.schemaDelete.__typename === 'SchemaDeleteRetry') {
          this.log(result.schemaDelete.reason);
          this.log('Waiting for other schema registry actions to complete...');
          result = null;
        } else if (result.schemaDelete.__typename === 'SchemaDeleteSuccess') {
          const { errors, changes } = result.schemaDelete;

          if (errors) {
            const unmaskedErrors = useFragment(RenderErrors_SchemaErrorConnectionFragment, errors);
            if (unmaskedErrors.edges.length > 0) {
              this.log(renderErrors(errors));
            }
          }

          if (changes) {
            const unmaskedChanges = useFragment(RenderChanges_SchemaChanges, changes);
            if (unmaskedChanges.edges.length > 0) {
              this.log('');
              this.log(renderChanges(changes));
            }
          }
          this.log('');

          if (result.schemaDelete.valid) {
            this.logSuccess(
              flags.dryRun
                ? `Deleting "${service}" will produce a composable graph. But be sure to review changes to ensure this is safe.`
                : `Deleted "${service}" from target`,
            );
          } else {
            this.logWarning(
              flags.dryRun
                ? `Your graph will NOT be composable if "${service}" is deleted.`
                : `Deleting "${service}" produced an uncomposable graph.`,
            );
          }

          this.exit(0);
        } else {
          this.logFailure(`Failed to delete "${service}"`);
          const errors = result.schemaDelete.errors;

          if (errors) {
            throw new APIError(renderErrors(errors));
          }
        }
      } while (result === null);
    } catch (error) {
      if (error instanceof Errors.CLIError) {
        throw error;
      } else {
        this.logFailure(`Failed to complete`);
        throw new UnexpectedError(error);
      }
    }
  }
}

async function confirm(message: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const answer = (await rl.question(`${message} `)).trim().toLowerCase();
      if (answer === 'y' || answer === 'yes') return true;
      if (answer === 'n' || answer === 'no') return false;
    }
  } finally {
    rl.close();
  }
}
