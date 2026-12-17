import typeDefs from '../__generated__/schema.graphql?raw';
import {
  buildSchema,
  isObjectType,
  Kind,
  type GraphQLFieldResolver,
  type GraphQLSchema,
} from 'graphql';
import type { Resolvers } from '../__generated__/types';
import type { Context } from '../answer/context';
import { answerByDefault, isPlaceholder } from '../answer/placeholder';
import { features, type Feature } from '../features';
import { activityResolvers } from '../resolvers/activity';
import { alertResolvers } from '../resolvers/alerts';
import { appResolvers } from '../resolvers/apps';
import { billingResolvers } from '../resolvers/billing';
import { compositionResolvers } from '../resolvers/composition';
import { dashboardResolvers } from '../resolvers/dashboard';
import { deliveryResolvers } from '../resolvers/deliveries';
import { explorerResolvers } from '../resolvers/explorer';
import { extensionResolvers } from '../resolvers/extensions';
import { labResolvers } from '../resolvers/lab';
import { membershipResolvers } from '../resolvers/membership';
import { organizationResolvers } from '../resolvers/organization';
import { organizationChannelResolvers } from '../resolvers/organization-channels';
import { organizationLifecycleResolvers } from '../resolvers/organization-lifecycle';
import { pinResolvers } from '../resolvers/pins';
import { planUsageResolvers } from '../resolvers/plan-usage';
import { policyResolvers } from '../resolvers/policy';
import { projectResolvers } from '../resolvers/project';
import { proposalResolvers } from '../resolvers/proposals';
import { savedFilterResolvers } from '../resolvers/saved-filters';
import { schemaHistoryResolvers } from '../resolvers/schema-history';
import { settingsResolvers } from '../resolvers/settings';
import { ssoResolvers } from '../resolvers/sso';
import { supportResolvers } from '../resolvers/support';
import { tokenResolvers } from '../resolvers/tokens';
import { traceResolvers } from '../resolvers/traces';
import { usageResolvers } from '../resolvers/usage';

const resolvers: readonly Resolvers[] = [
  activityResolvers,
  extensionResolvers,
  compositionResolvers,
  organizationChannelResolvers,
  dashboardResolvers,
  pinResolvers,
  alertResolvers,
  deliveryResolvers,
  appResolvers,
  labResolvers,
  explorerResolvers,
  membershipResolvers,
  savedFilterResolvers,
  organizationLifecycleResolvers,
  organizationResolvers,
  planUsageResolvers,
  billingResolvers,
  policyResolvers,
  supportResolvers,
  projectResolvers,
  proposalResolvers,
  schemaHistoryResolvers,
  settingsResolvers,
  ssoResolvers,
  tokenResolvers,
  traceResolvers,
  usageResolvers,
];

function attach(schema: GraphQLSchema, resolvers: Resolvers) {
  for (const [typeName, fields] of Object.entries(resolvers)) {
    const type = schema.getType(typeName);
    if (!isObjectType(type)) {
      throw new Error(`Nectar has resolvers for "${typeName}", which is not a type in the API.`);
    }
    for (const [fieldName, resolve] of Object.entries(fields as Record<string, unknown>)) {
      const field = type.getFields()[fieldName];
      if (!field) {
        throw new Error(`Nectar answers "${typeName}.${fieldName}", which the API does not have.`);
      }
      if (field.resolve) {
        throw new Error(`Nectar answers "${typeName}.${fieldName}" twice.`);
      }
      const written = resolve as GraphQLFieldResolver<unknown, Context>;
      // Under a made-up parent there is no world object to read, so the field is made up too.
      field.resolve = (source, args, context, info) =>
        isPlaceholder(source)
          ? answerByDefault(source, args, context, info)
          : written(source, args, context, info);
    }
  }
}

// A field marked `@inFlight` is refused when its feature is off, as the API would not know it.
function gate(schema: GraphQLSchema) {
  for (const type of Object.values(schema.getTypeMap())) {
    if (!isObjectType(type)) {
      continue;
    }
    for (const field of Object.values(type.getFields())) {
      const mark = field.astNode?.directives?.find(one => one.name.value === 'inFlight');
      const value = mark?.arguments?.[0]?.value;
      if (value?.kind !== Kind.STRING) {
        continue;
      }
      const feature = value.value as Feature;
      if (!(feature in features)) {
        throw new Error(
          `Nectar: "${type.name}.${field.name}" is marked for "${feature}", which features.ts does not list.`,
        );
      }
      const written = field.resolve as GraphQLFieldResolver<unknown, Context> | undefined;
      if (!written) {
        throw new Error(`Nectar: "${type.name}.${field.name}" is in flight and has no answer.`);
      }
      field.resolve = (source, args, context, info) => {
        if (!context.features.has(feature)) {
          throw new Error(
            `Cannot query field "${field.name}" on type "${type.name}": "${feature}" is not in the API yet.`,
          );
        }
        return written(source, args, context, info);
      };
    }
  }
}

let built: GraphQLSchema | undefined;

/** The API's schema as codegen wrote it, with nectar's answers on it. Built once and shared. */
export function apiSchema(): GraphQLSchema {
  if (!built) {
    built = buildSchema(typeDefs, { assumeValidSDL: true });
    for (const part of resolvers) {
      attach(built, part);
    }
    gate(built);
  }
  return built;
}
