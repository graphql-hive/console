import {
  isAbstractType,
  isEnumType,
  isListType,
  isNonNullType,
  isObjectType,
  type GraphQLFieldResolver,
  type GraphQLOutputType,
  type GraphQLSchema,
} from 'graphql';
import type { Context } from './context';

const isError = (name: string) => /errors?$/i.test(name);

const made = Symbol('nectar placeholder');

const stand = (fields: Record<string, unknown> = {}) => ({ ...fields, [made]: true });

/** Whether a parent is a stand-in nectar made up, which a written resolver has nothing to read from. */
export const isPlaceholder = (source: unknown) =>
  typeof source === 'object' && source !== null && made in source;

function placeholder(
  type: GraphQLOutputType,
  coordinate: string,
  schema: GraphQLSchema,
  now: Date,
  required = false,
): unknown {
  if (isNonNullType(type)) {
    return placeholder(type.ofType, coordinate, schema, now, true);
  }
  if (isListType(type)) {
    return [];
  }
  // A result that could carry an error says there was none.
  if (!required && (isError(type.name) || isError(coordinate))) {
    return null;
  }
  if (isObjectType(type)) {
    return stand();
  }
  if (isAbstractType(type)) {
    const possible = schema.getPossibleTypes(type);
    const chosen = possible.find(candidate => !isError(candidate.name)) ?? possible[0];
    return chosen ? stand({ __typename: chosen.name }) : null;
  }
  if (isEnumType(type)) {
    return type.getValues()[0]?.value ?? null;
  }
  if (!required) {
    return null;
  }
  switch (type.name) {
    case 'Int':
    case 'Float':
    case 'SafeInt':
      return 0;
    case 'Boolean':
      return false;
    case 'DateTime':
    case 'DateTime64':
      return now.toISOString();
    case 'Date':
      return now.toISOString().slice(0, 10);
    case 'JSON':
    case 'JSONObject':
    case 'JSONSchemaObject':
      return {};
    default:
      return `[${coordinate}]`;
  }
}

/**
 * Answers a field no resolver was written for. What the parent already carries is used as it is;
 * anything else gets a placeholder of the right type, and the field is noted as not covered yet.
 */
export const answerByDefault: GraphQLFieldResolver<unknown, Context> = (
  source,
  _args,
  context,
  info,
) => {
  if (typeof source === 'object' && source !== null && Object.hasOwn(source, info.fieldName)) {
    const value = (source as Record<string, unknown>)[info.fieldName];
    if (value !== undefined) {
      return value;
    }
  }
  const coordinate = `${info.parentType.name}.${info.fieldName}`;
  context.placeholders.add(coordinate);
  return placeholder(info.returnType, coordinate, info.schema, context.now);
};
