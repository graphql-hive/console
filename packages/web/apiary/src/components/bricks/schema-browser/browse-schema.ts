import {
  getNamedType,
  isEnumType,
  isInputObjectType,
  isInterfaceType,
  isObjectType,
  isScalarType,
  isUnionType,
  type GraphQLField,
  type GraphQLNamedType,
  type GraphQLObjectType,
  type GraphQLSchema,
} from 'graphql';

export type RootOperation = 'query' | 'mutation' | 'subscription';

/** Where the browser is: a root type, then the fields followed from it. Undefined is the root. */
export type BrowsePath = { rootOperation: RootOperation; fields: readonly string[] };

export type BrowseRoot = {
  rootOperation: RootOperation;
  name: string;
  fieldCount: number;
  description: string;
};

export type BrowseEntry = {
  name: string;
  /** The name as it reads in the schema, with a field's arguments: `reviews(first: Int = 3)`. */
  signature: string;
  type?: string;
  description?: string;
  /** A field, which can be added to the operation and followed to its type. */
  field: boolean;
};

export type BrowseView = {
  name: string;
  kind: string;
  description?: string;
  /** The heading over the entries: "Fields", "Values" or "Possible types". */
  section?: string;
  entries: BrowseEntry[];
};

const ROOTS: readonly RootOperation[] = ['query', 'mutation', 'subscription'];

const rootType = (
  schema: GraphQLSchema,
  rootOperation: RootOperation,
): GraphQLObjectType | undefined => {
  if (rootOperation === 'query') return schema.getQueryType() ?? undefined;
  if (rootOperation === 'mutation') return schema.getMutationType() ?? undefined;
  return schema.getSubscriptionType() ?? undefined;
};

/** What each root type is for, when the schema does not say. */
export type RootDescriptions = Record<RootOperation, string>;

export const browseRoots = (schema: GraphQLSchema, descriptions: RootDescriptions): BrowseRoot[] =>
  ROOTS.flatMap(rootOperation => {
    const type = rootType(schema, rootOperation);
    return type
      ? [
          {
            rootOperation,
            name: type.name,
            fieldCount: Object.keys(type.getFields()).length,
            description: type.description ?? descriptions[rootOperation],
          },
        ]
      : [];
  });

const kindOf = (type: GraphQLNamedType): string => {
  if (isObjectType(type)) return 'type';
  if (isInterfaceType(type)) return 'interface';
  if (isUnionType(type)) return 'union';
  if (isEnumType(type)) return 'enum';
  if (isInputObjectType(type)) return 'input';
  return isScalarType(type) ? 'scalar' : 'type';
};

const signatureOf = (field: GraphQLField<unknown, unknown>): string => {
  if (field.args.length === 0) return field.name;
  const args = field.args.map(arg => {
    const fallback = arg.defaultValue === undefined ? '' : ` = ${JSON.stringify(arg.defaultValue)}`;
    return `${arg.name}: ${String(arg.type)}${fallback}`;
  });
  return `${field.name}(${args.join(', ')})`;
};

/** The type at the end of a path, or nothing when the schema no longer has that path. */
export const typeAt = (schema: GraphQLSchema, path: BrowsePath): GraphQLNamedType | undefined => {
  let type: GraphQLNamedType | undefined = rootType(schema, path.rootOperation);
  for (const name of path.fields) {
    if (!type || !(isObjectType(type) || isInterfaceType(type))) return undefined;
    const field: GraphQLField<unknown, unknown> | undefined = type.getFields()[name];
    type = field ? getNamedType(field.type) : undefined;
  }
  return type;
};

/** The field at the end of a path: its signature, what it returns and its own description. */
export const fieldAt = (schema: GraphQLSchema, path: BrowsePath): BrowseEntry | undefined => {
  const name = path.fields[path.fields.length - 1];
  const parent = typeAt(schema, { ...path, fields: path.fields.slice(0, -1) });
  if (name === undefined || !parent || !(isObjectType(parent) || isInterfaceType(parent))) {
    return undefined;
  }
  const field: GraphQLField<unknown, unknown> | undefined = parent.getFields()[name];
  return field
    ? {
        name: field.name,
        signature: signatureOf(field),
        type: String(field.type),
        description: field.description ?? undefined,
        field: true,
      }
    : undefined;
};

/** The headings over a type's entries. */
export type BrowseHeadings = { fields: string; values: string; possibleTypes: string };

export const browseView = (type: GraphQLNamedType, headings: BrowseHeadings): BrowseView => {
  const about = { name: type.name, kind: kindOf(type), description: type.description ?? undefined };

  if (isObjectType(type) || isInterfaceType(type)) {
    return {
      ...about,
      section: headings.fields,
      entries: Object.values(type.getFields()).map(field => ({
        name: field.name,
        signature: signatureOf(field),
        type: String(field.type),
        description: field.description ?? undefined,
        field: true,
      })),
    };
  }
  if (isEnumType(type)) {
    return {
      ...about,
      section: headings.values,
      entries: type.getValues().map(value => ({
        name: value.name,
        signature: value.name,
        description: value.description ?? undefined,
        field: false,
      })),
    };
  }
  if (isUnionType(type)) {
    return {
      ...about,
      section: headings.possibleTypes,
      entries: type.getTypes().map(member => ({
        name: member.name,
        signature: member.name,
        description: member.description ?? undefined,
        field: false,
      })),
    };
  }
  return { ...about, entries: [] };
};
