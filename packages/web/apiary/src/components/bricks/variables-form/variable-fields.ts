import {
  isEnumType,
  isInputObjectType,
  isListType,
  isNonNullType,
  Kind,
  parse,
  print,
  typeFromAST,
  type GraphQLInputType,
  type GraphQLSchema,
  type OperationDefinitionNode,
  type TypeNode,
} from 'graphql';

/** How a variable, or a part of one, is filled in. Lists and objects open lazily, so a type that holds itself is fine. */
export type VariableShape =
  | {
      kind: 'scalar';
      typeLabel: string;
      required: boolean;
      /** How typed text becomes a value. */
      reads: 'text' | 'number' | 'boolean' | 'json';
      /** The only values there are, for an enum or a Boolean, as they are written in JSON. */
      options?: readonly unknown[];
    }
  | { kind: 'list'; typeLabel: string; required: boolean; item: () => VariableShape }
  | { kind: 'object'; typeLabel: string; required: boolean; fields: () => VariableField[] };

export type VariableField = {
  name: string;
  shape: VariableShape;
  /** The default as written in the operation or the schema. A part with one is never required. */
  defaultLabel?: string;
};

const TEXT = new Set(['String', 'ID']);
const NUMBER = new Set(['Int', 'Float']);

const readsOf = (name: string): 'text' | 'number' | 'boolean' | 'json' => {
  if (TEXT.has(name)) return 'text';
  if (NUMBER.has(name)) return 'number';
  if (name === 'Boolean') return 'boolean';
  return 'json';
};

const BOOLEANS = [true, false] as const;

const scalar = (name: string, typeLabel: string, required: boolean): VariableShape => {
  const reads = readsOf(name);
  return {
    kind: 'scalar',
    typeLabel,
    required,
    reads,
    options: reads === 'boolean' ? BOOLEANS : undefined,
  };
};

const shapeOfType = (type: GraphQLInputType, hasDefault = false): VariableShape => {
  const required = isNonNullType(type) && !hasDefault;
  const inner = isNonNullType(type) ? type.ofType : type;
  const typeLabel = String(type);

  if (isListType(inner)) {
    return { kind: 'list', typeLabel, required, item: () => shapeOfType(inner.ofType) };
  }
  if (isInputObjectType(inner)) {
    return {
      kind: 'object',
      typeLabel,
      required,
      fields: () =>
        Object.values(inner.getFields()).map(field => ({
          name: field.name,
          shape: shapeOfType(field.type, field.defaultValue !== undefined),
          defaultLabel:
            field.defaultValue === undefined ? undefined : JSON.stringify(field.defaultValue),
        })),
    };
  }
  if (isEnumType(inner)) {
    return {
      kind: 'scalar',
      typeLabel,
      required,
      reads: 'text',
      options: inner.getValues().map(value => value.name),
    };
  }
  return scalar(inner.name, typeLabel, required);
};

// With no schema the operation still says which variables are lists; a named type it does not
// know is read as JSON, so an input object can be typed in whole.
const shapeOfNode = (node: TypeNode, hasDefault = false): VariableShape => {
  const required = node.kind === Kind.NON_NULL_TYPE && !hasDefault;
  const inner = node.kind === Kind.NON_NULL_TYPE ? node.type : node;
  const typeLabel = print(node);

  if (inner.kind === Kind.LIST_TYPE) {
    return { kind: 'list', typeLabel, required, item: () => shapeOfNode(inner.type) };
  }
  return scalar(inner.name.value, typeLabel, required);
};

export type OperationVariables =
  | { ok: true; variables: VariableField[] }
  | { ok: false; message: string };

/** The variables the operation declares: the named one, or the first when no name is given. */
export const operationVariables = ({
  query,
  operationName,
  schema,
}: {
  query: string;
  operationName?: string;
  schema?: GraphQLSchema;
}): OperationVariables => {
  if (!query.trim()) return { ok: true, variables: [] };

  let operations: OperationDefinitionNode[];
  try {
    operations = parse(query).definitions.filter(
      (definition): definition is OperationDefinitionNode =>
        definition.kind === Kind.OPERATION_DEFINITION,
    );
  } catch {
    return {
      ok: false,
      message: 'The operation has a syntax error, so its variables cannot be read.',
    };
  }

  const operation =
    operations.find(candidate => candidate.name?.value === operationName) ?? operations[0];

  return {
    ok: true,
    variables: (operation?.variableDefinitions ?? []).map(definition => {
      const hasDefault = definition.defaultValue !== undefined;
      let type: GraphQLInputType | undefined;
      try {
        type = schema
          ? (typeFromAST(schema, definition.type) as GraphQLInputType | undefined)
          : undefined;
      } catch {
        type = undefined;
      }
      return {
        name: definition.variable.name.value,
        shape: type ? shapeOfType(type, hasDefault) : shapeOfNode(definition.type, hasDefault),
        defaultLabel: definition.defaultValue ? print(definition.defaultValue) : undefined,
      };
    }),
  };
};

/** Whether a variable holds a list or object inside another, so its form needs room to indent. */
export const isNested = (shape: VariableShape): boolean => {
  if (shape.kind === 'list') return shape.item().kind !== 'scalar';
  if (shape.kind === 'object') return shape.fields().some(field => field.shape.kind !== 'scalar');
  return false;
};

export const isSetValue = (value: unknown) => value !== undefined && value !== null;

/** What the input shows for a value. */
export const valueText = (value: unknown): string => {
  if (value === undefined || value === null) return '';
  return typeof value === 'string' ? value : JSON.stringify(value);
};

/** What typed text means for a scalar. Text that does not fit the type is kept as text, so nothing typed is lost. */
export const textValue = (text: string, reads: 'text' | 'number' | 'boolean' | 'json'): unknown => {
  if (text === '') return undefined;
  if (reads === 'text') return text;
  const trimmed = text.trim();
  if (reads === 'number') {
    const number = Number(trimmed);
    return trimmed !== '' && Number.isFinite(number) ? number : text;
  }
  if (reads === 'boolean') {
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    return text;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return text;
  }
};

export type ValuePath = (string | number)[];

/** A copy of `root` with the value at `path` replaced. In an object, undefined removes the key; in a list it leaves null. */
export const setAt = (root: unknown, path: ValuePath, value: unknown): unknown => {
  const [head, ...rest] = path;
  if (head === undefined) return value;

  if (typeof head === 'number') {
    const list = Array.isArray(root) ? [...(root as unknown[])] : [];
    list[head] = setAt(list[head], rest, value) ?? null;
    return list;
  }

  const record =
    typeof root === 'object' && root !== null && !Array.isArray(root)
      ? { ...(root as Record<string, unknown>) }
      : {};
  const next = setAt(record[head], rest, value);
  if (next === undefined) delete record[head];
  else record[head] = next;
  return record;
};

export const getAt = (root: unknown, path: ValuePath): unknown => {
  let current = root;
  for (const key of path) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string | number, unknown>)[key];
  }
  return current;
};
