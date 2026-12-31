import {
  getOperationAST,
  isEnumType,
  isInputObjectType,
  isListType,
  isNonNullType,
  typeFromAST,
  type DocumentNode,
  type GraphQLInputType,
  type GraphQLSchema,
} from 'graphql';

/** Names that have to point at something in the demo world for an operation to get past them. */
const known: Record<string, string> = {
  organizationSlug: 'acme',
  projectSlug: 'storefront-api',
  targetSlug: 'production',
};

function valueFor(type: GraphQLInputType, required = false, name = ''): unknown {
  if (isNonNullType(type)) {
    return valueFor(type.ofType, true, name);
  }
  if (!required) {
    return null;
  }
  if (isListType(type)) {
    return [];
  }
  if (isEnumType(type)) {
    return type.getValues()[0]?.name;
  }
  if (isInputObjectType(type)) {
    const fields = Object.values(type.getFields());
    if (type.isOneOf) {
      // A reference by its slugs can be filled in; one by id cannot.
      const first = fields.find(field => field.name === 'bySelector') ?? fields[0];
      return first ? { [first.name]: valueFor(first.type, true) } : {};
    }
    return Object.fromEntries(
      fields
        .filter(field => isNonNullType(field.type) && field.defaultValue === undefined)
        .map(field => [field.name, valueFor(field.type, false, field.name)]),
    );
  }
  switch (type.name) {
    case 'Int':
    case 'Float':
    case 'SafeInt':
      return 1;
    case 'Boolean':
      return false;
    case 'DateTime':
    case 'DateTime64':
      // Yesterday, which every plan's retention reaches.
      return new Date(Date.now() - 86_400_000).toISOString();
    case 'Date':
      return '2026-01-01';
    case 'JSON':
    case 'JSONObject':
    case 'JSONSchemaObject':
      return {};
    default:
      return known[name] ?? 'anything';
  }
}

/** The least an operation needs to run: a value for each variable it requires. For specs. */
export function requiredVariables(
  schema: GraphQLSchema,
  document: DocumentNode,
): Record<string, unknown> {
  const variables: Record<string, unknown> = {};
  for (const definition of getOperationAST(document)?.variableDefinitions ?? []) {
    const type = typeFromAST(schema, definition.type) as GraphQLInputType | undefined;
    if (type && isNonNullType(type) && !definition.defaultValue) {
      const name = definition.variable.name.value;
      variables[name] = valueFor(type, false, name);
    }
  }
  return variables;
}
