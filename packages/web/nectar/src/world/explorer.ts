import {
  getNamedType,
  isEnumType,
  isInputObjectType,
  isInterfaceType,
  isObjectType,
  isScalarType,
  isUnionType,
  Kind,
  parse,
  print,
  TypeInfo,
  visit,
  visitWithTypeInfo,
  type GraphQLArgument,
  type GraphQLInputType,
  type GraphQLNamedType,
  type GraphQLSchema,
} from 'graphql';
import { schemaOf, type VersionNode } from './history';
import { trafficOf } from './traffic';
import type { Operation } from './types';

/** A schema version as the explorer shows it, with the usage of a span of time. */
export type ExplorerNode = {
  version: VersionNode;
  schema: GraphQLSchema;
  now: Date;
  from: number;
  to: number;
  /** The types to list, when it is the unused or the deprecated view and not the whole schema. */
  types?: TypeNode[];
  /** In the unused view everything listed reads as unused, as the API answers it. */
  unused?: boolean;
};

/** A field, an input field, an argument, an enum value or a union member. */
export type PartNode = {
  explorer: ExplorerNode;
  coordinate: string;
  name: string;
  description?: string | null;
  type?: string;
  defaultValue?: string | null;
  deprecationReason?: string | null;
  args?: PartNode[];
};

export type TypeNode = {
  __typename:
    | 'GraphQLObjectType'
    | 'GraphQLInterfaceType'
    | 'GraphQLUnionType'
    | 'GraphQLEnumType'
    | 'GraphQLInputObjectType'
    | 'GraphQLScalarType';
  explorer: ExplorerNode;
  coordinate: string;
  name: string;
  description?: string | null;
  interfaces?: string[];
  fields?: PartNode[];
  values?: PartNode[];
  members?: PartNode[];
};

export type UsageNode = { explorer: ExplorerNode; coordinate: string };

const argumentNode = (
  explorer: ExplorerNode,
  coordinate: string,
  argument: GraphQLArgument,
): PartNode => ({
  explorer,
  coordinate,
  name: argument.name,
  description: argument.description,
  type: String(argument.type),
  defaultValue: argument.astNode?.defaultValue ? print(argument.astNode.defaultValue) : null,
  deprecationReason: argument.deprecationReason,
});

/** One of a schema's types, with everything the explorer lists under it. */
export function typeNode(explorer: ExplorerNode, type: GraphQLNamedType): TypeNode {
  const base = { explorer, coordinate: type.name, name: type.name, description: type.description };
  if (isObjectType(type) || isInterfaceType(type)) {
    return {
      ...base,
      __typename: isObjectType(type) ? 'GraphQLObjectType' : 'GraphQLInterfaceType',
      interfaces: type.getInterfaces().map(one => one.name),
      fields: Object.values(type.getFields()).map(field => ({
        explorer,
        coordinate: `${type.name}.${field.name}`,
        name: field.name,
        description: field.description,
        type: String(field.type),
        deprecationReason: field.deprecationReason,
        args: field.args.map(argument =>
          argumentNode(explorer, `${type.name}.${field.name}.${argument.name}`, argument),
        ),
      })),
    };
  }
  if (isInputObjectType(type)) {
    return {
      ...base,
      __typename: 'GraphQLInputObjectType',
      fields: Object.values(type.getFields()).map(field => ({
        explorer,
        coordinate: `${type.name}.${field.name}`,
        name: field.name,
        description: field.description,
        type: String(field.type),
        defaultValue: field.astNode?.defaultValue ? print(field.astNode.defaultValue) : null,
        deprecationReason: field.deprecationReason,
      })),
    };
  }
  if (isEnumType(type)) {
    return {
      ...base,
      __typename: 'GraphQLEnumType',
      values: type.getValues().map(value => ({
        explorer,
        coordinate: `${type.name}.${value.name}`,
        name: value.name,
        description: value.description,
        deprecationReason: value.deprecationReason,
      })),
    };
  }
  if (isUnionType(type)) {
    return {
      ...base,
      __typename: 'GraphQLUnionType',
      members: type.getTypes().map(member => ({
        explorer,
        coordinate: `${type.name}.${member.name}`,
        name: member.name,
      })),
    };
  }
  return { ...base, __typename: 'GraphQLScalarType' };
}

/** Every type of the schema, the built-in scalars with them, by name. */
export const typesOf = (explorer: ExplorerNode): TypeNode[] =>
  Object.values(explorer.schema.getTypeMap())
    .filter(type => !type.name.startsWith('__'))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(type => typeNode(explorer, type));

export function explorerOf(
  version: VersionNode,
  now: Date,
  from: number,
  to: number,
): ExplorerNode | null {
  const sdl = version.composed.sdl;
  return sdl ? { version, schema: schemaOf(sdl), now, from, to } : null;
}

const touched = new WeakMap<GraphQLSchema, Map<Operation, Set<string>>>();

/**
 * Everything in the schema an operation uses, as usage reporting counts it: each field with its
 * parent type and arguments, the scalars and enums it returns, the unions its types are members
 * of, and the whole of every input type and enum it takes.
 */
function usedBy(schema: GraphQLSchema, operation: Operation): Set<string> {
  let known = touched.get(schema);
  if (!known) {
    known = new Map();
    touched.set(schema, known);
  }
  const held = known.get(operation);
  if (held) {
    return held;
  }
  const found = new Set<string>();
  const unions = Object.values(schema.getTypeMap()).filter(isUnionType);
  const taken = (type: GraphQLInputType | GraphQLNamedType) => {
    const named = getNamedType(type);
    if (found.has(named.name) && !isScalarType(named)) {
      return;
    }
    found.add(named.name);
    if (isEnumType(named)) {
      for (const value of named.getValues()) {
        found.add(`${named.name}.${value.name}`);
      }
    } else if (isInputObjectType(named)) {
      for (const field of Object.values(named.getFields())) {
        found.add(`${named.name}.${field.name}`);
        taken(field.type);
      }
    }
  };
  const info = new TypeInfo(schema);
  try {
    visit(
      parse(operation.document),
      visitWithTypeInfo(info, {
        VariableDefinition() {
          const type = info.getInputType();
          if (type) {
            taken(type);
          }
        },
        Field(node) {
          const parent = info.getParentType();
          const field = info.getFieldDef();
          if (!parent || !field) {
            return;
          }
          found.add(parent.name);
          found.add(`${parent.name}.${node.name.value}`);
          for (const union of unions) {
            if (union.getTypes().some(member => member.name === parent.name)) {
              found.add(union.name);
              found.add(`${union.name}.${parent.name}`);
            }
          }
          const returned = getNamedType(field.type);
          if (isScalarType(returned) || isEnumType(returned)) {
            taken(returned);
          }
          for (const argument of node.arguments ?? []) {
            found.add(`${parent.name}.${node.name.value}.${argument.name.value}`);
            const type = field.args.find(one => one.name === argument.name.value)?.type;
            if (type) {
              taken(type);
            }
          }
        },
      }),
    );
  } catch {
    // An operation the schema no longer accepts uses nothing in it.
  }
  known.set(operation, found);
  return found;
}

export type CoordinateUsage = {
  total: number;
  failures: number;
  clients: Set<string>;
  /** Each operation that uses it, with its requests. */
  operations: Map<Operation, number>;
};

const counted = new WeakMap<ExplorerNode, Map<string, CoordinateUsage>>();

/** The usage of every coordinate of the explorer's schema, over its span of time. */
export function usageOf(explorer: ExplorerNode): Map<string, CoordinateUsage> {
  let usage = counted.get(explorer);
  if (!usage) {
    usage = new Map();
    const traffic = trafficOf(explorer.version.target, explorer.now);
    const { from, to } = explorer;
    for (const operation of new Set(traffic.atoms.map(atom => atom.operation))) {
      const mine = traffic.atoms.filter(atom => atom.operation === operation);
      const total = traffic.requests(atom => atom.operation === operation, from, to);
      if (total === 0) {
        continue;
      }
      const failures = traffic.failures(atom => atom.operation === operation, from, to);
      const clients = [...new Set(mine.map(atom => atom.client))].filter(
        client =>
          traffic.requests(
            atom => atom.operation === operation && atom.client === client,
            from,
            to,
          ) > 0,
      );
      for (const coordinate of usedBy(explorer.schema, operation)) {
        let one = usage.get(coordinate);
        if (!one) {
          one = { total: 0, failures: 0, clients: new Set(), operations: new Map() };
          usage.set(coordinate, one);
        }
        one.total += total;
        one.failures += failures;
        one.operations.set(operation, total);
        for (const client of clients) {
          one.clients.add(client);
        }
      }
    }
    counted.set(explorer, usage);
  }
  return usage;
}

/** The parts of each type nothing asked for in the span, by the API's rule. */
export function unusedTypes(explorer: ExplorerNode): TypeNode[] {
  const used = usageOf(explorer);
  return typesOf(explorer).flatMap(type => {
    if (type.__typename === 'GraphQLObjectType' || type.__typename === 'GraphQLInterfaceType') {
      const fields = (type.fields ?? [])
        .map(field => ({
          ...field,
          args: (field.args ?? []).filter(argument => !used.has(argument.coordinate)),
        }))
        .filter(field => field.args.length > 0 || !used.has(field.coordinate));
      return fields.length > 0 ? [{ ...type, fields }] : [];
    }
    if (type.__typename === 'GraphQLInputObjectType') {
      const fields = (type.fields ?? []).filter(field => !used.has(field.coordinate));
      return fields.length > 0 ? [{ ...type, fields }] : [];
    }
    return used.has(type.coordinate) ? [] : [type];
  });
}

/** The deprecated parts of each type, by the API's rule. An enum with one is kept whole. */
export function deprecatedTypes(explorer: ExplorerNode): TypeNode[] {
  const deprecated = (part: PartNode) => part.deprecationReason != null;
  return typesOf(explorer).flatMap(type => {
    if (type.fields) {
      const fields = type.fields
        .map(field => ({ ...field, args: field.args?.filter(deprecated) }))
        .filter(field => deprecated(field) || (field.args?.length ?? 0) > 0);
      return fields.length > 0 ? [{ ...type, fields }] : [];
    }
    return type.values?.some(deprecated) ? [type] : [];
  });
}

const defined = new WeakMap<VersionNode, Map<string, string[]>>();

/** The services that define a type or a field, in a version put together from services. */
export function ownersOf(version: VersionNode, coordinate: string): string[] | null {
  if (!('services' in version.schema)) {
    return null;
  }
  let owners = defined.get(version);
  if (!owners) {
    owners = new Map();
    const add = (key: string, service: string) => {
      const list = owners!.get(key) ?? [];
      if (!list.includes(service)) {
        list.push(service);
      }
      owners!.set(key, list);
    };
    for (const service of version.schema.services) {
      for (const definition of parse(service.sdl).definitions) {
        if (
          !('name' in definition) ||
          !definition.name ||
          definition.kind === Kind.DIRECTIVE_DEFINITION
        ) {
          continue;
        }
        const type = definition.name.value;
        add(type, service.name);
        const parts =
          'fields' in definition
            ? (definition.fields ?? [])
            : 'values' in definition
              ? (definition.values ?? [])
              : [];
        for (const part of parts) {
          const external =
            'directives' in part && part.directives?.some(one => one.name.value === 'external');
          if (!external) {
            add(`${type}.${part.name.value}`, service.name);
          }
        }
      }
    }
    defined.set(version, owners);
  }
  // An argument is its field's, and a union member is the union's.
  const [type, part] = coordinate.split('.');
  return owners.get(part ? `${type}.${part}` : type!) ?? owners.get(type!) ?? null;
}
