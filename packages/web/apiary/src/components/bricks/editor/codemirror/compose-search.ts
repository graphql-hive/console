import {
  getNamedType,
  isInterfaceType,
  isObjectType,
  Kind,
  parse,
  type GraphQLField,
  type GraphQLInterfaceType,
  type GraphQLObjectType,
  type GraphQLSchema,
  type OperationDefinitionNode,
  type SelectionSetNode,
} from 'graphql';
import { selectActiveOperationIndex } from './active-operation';
import type { ComposeTarget, RootOperation } from './compose-marks';

type Match = {
  name: string;
  /** The field with the type it belongs to, such as `Product.reviews`. */
  coordinate: string;
  typeLabel: string;
};

/** A matching field the operation already picks. */
export type PickedMatch = Match & { pos: number; line: number };

/** A matching field that can be ticked into the operation where it is now. */
export type AddableMatch = Match & { target: ComposeTarget };

export type ComposeSearchResult = { picked: PickedMatch[]; addable: AddableMatch[] };

type Composite = GraphQLObjectType | GraphQLInterfaceType;

const match = (parent: Composite, field: GraphQLField<unknown, unknown>): Match => ({
  name: field.name,
  coordinate: `${parent.name}.${field.name}`,
  typeLabel: String(field.type),
});

/**
 * Fields whose name holds `term`, in the operation the caret is in: the ones it picks, then the
 * ones that could be added under a selection it already has. Names that start with the term come
 * first. An empty document offers the query type's fields.
 */
export const composeSearch = ({
  query,
  schema,
  cursor,
  term,
  limit = 8,
}: {
  query: string;
  schema: GraphQLSchema;
  cursor: number;
  term: string;
  limit?: number;
}): ComposeSearchResult => {
  const result: ComposeSearchResult = { picked: [], addable: [] };
  const wanted = term.trim().toLowerCase();
  if (wanted === '') return result;
  const matches = (name: string) => name.toLowerCase().includes(wanted);

  const offer = (
    parent: Composite,
    rootOperation: RootOperation,
    path: string[],
    skip: Set<string>,
  ) => {
    for (const field of Object.values(parent.getFields())) {
      if (skip.has(field.name) || !matches(field.name)) continue;
      result.addable.push({
        ...match(parent, field),
        target: { rootOperation, path: [...path, field.name] },
      });
    }
  };

  const walk = (
    set: SelectionSetNode,
    parent: Composite,
    rootOperation: RootOperation,
    path: string[],
  ) => {
    const fields = parent.getFields();
    const present = new Set<string>();
    const inner: (() => void)[] = [];

    for (const selection of set.selections) {
      if (selection.kind !== Kind.FIELD || !selection.loc) continue;
      const name = selection.name.value;
      present.add(name);
      const field = fields[name];
      if (!field) continue;

      if (matches(name)) {
        result.picked.push({
          ...match(parent, field),
          pos: selection.loc.start,
          line: query.slice(0, selection.loc.start).split('\n').length,
        });
      }
      const named = getNamedType(field.type);
      const selectionSet = selection.selectionSet;
      if (selectionSet && (isObjectType(named) || isInterfaceType(named))) {
        inner.push(() => walk(selectionSet, named, rootOperation, [...path, name]));
      }
    }

    // A type's own fields come before the fields of what is nested in it.
    offer(parent, rootOperation, path, present);
    for (const descend of inner) descend();
  };

  if (query.trim() === '') {
    const root = schema.getQueryType();
    if (root) offer(root, 'query', [], new Set());
  } else {
    let operations: OperationDefinitionNode[];
    try {
      operations = parse(query).definitions.filter(
        (definition): definition is OperationDefinitionNode =>
          definition.kind === Kind.OPERATION_DEFINITION,
      );
    } catch {
      return result;
    }
    const ranges = operations.map(operation => ({
      from: operation.loc?.start ?? 0,
      to: operation.loc?.end ?? 0,
    }));
    const operation = operations[selectActiveOperationIndex(ranges, cursor)];
    if (!operation) return result;
    const root =
      operation.operation === 'mutation'
        ? schema.getMutationType()
        : operation.operation === 'subscription'
          ? schema.getSubscriptionType()
          : schema.getQueryType();
    if (root) walk(operation.selectionSet, root, operation.operation, []);
  }

  const startsFirst = <T extends Match>(list: T[]) =>
    [
      ...list.filter(item => item.name.toLowerCase().startsWith(wanted)),
      ...list.filter(item => !item.name.toLowerCase().startsWith(wanted)),
    ].slice(0, limit);

  return { picked: startsFirst(result.picked), addable: startsFirst(result.addable) };
};
