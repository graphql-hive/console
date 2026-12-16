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

function valueFor(type: GraphQLInputType, required = false): unknown {
  if (isNonNullType(type)) {
    return valueFor(type.ofType, true);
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
      const first = fields[0];
      return first ? { [first.name]: valueFor(first.type, true) } : {};
    }
    return Object.fromEntries(
      fields
        .filter(field => isNonNullType(field.type) && field.defaultValue === undefined)
        .map(field => [field.name, valueFor(field.type)]),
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
      return '2026-01-01T00:00:00.000Z';
    case 'Date':
      return '2026-01-01';
    case 'JSON':
    case 'JSONObject':
    case 'JSONSchemaObject':
      return {};
    default:
      return 'anything';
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
      variables[definition.variable.name.value] = valueFor(type);
    }
  }
  return variables;
}
