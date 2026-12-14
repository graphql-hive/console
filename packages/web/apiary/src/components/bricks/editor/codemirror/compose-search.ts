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
import { operationKinds, type OperationKind } from '../../../../shared/operation-kinds';
import { selectActiveOperationIndex } from './active-operation';
import type { ComposeTarget } from './compose-marks';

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

/** A matching field under a selection the operation does not have yet, or under another root. */
export type ElsewhereMatch = Match & { target: ComposeTarget };

export type ComposeSearchResult = {
  picked: PickedMatch[];
  addable: AddableMatch[];
  elsewhere: ElsewhereMatch[];
};

const rootType = (schema: GraphQLSchema, operation: OperationKind) =>
  operation === 'mutation'
    ? schema.getMutationType()
    : operation === 'subscription'
      ? schema.getSubscriptionType()
      : schema.getQueryType();

type Composite = GraphQLObjectType | GraphQLInterfaceType;

// Enough matches to sort and cut from, without walking a whole large schema for a short term.
const ELSEWHERE_SCAN = 200;

const match = (parent: Composite, field: GraphQLField<unknown, unknown>): Match => ({
  name: field.name,
  coordinate: `${parent.name}.${field.name}`,
  typeLabel: String(field.type),
});

/**
 * Fields whose name holds `term`, in the operation the caret is in: the ones it picks, then the
 * ones that could be added under a selection it already has, then the rest of the schema with the
 * shortest path that reaches each, from the operation's root type first. Names that start with the
 * term come first. An empty document offers the query type's fields.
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
  const result: ComposeSearchResult = { picked: [], addable: [], elsewhere: [] };
  const wanted = term.trim().toLowerCase();
  if (wanted === '') return result;
  const matches = (name: string) => name.toLowerCase().includes(wanted);

  const offer = (
    parent: Composite,
    rootOperation: OperationKind,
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
    rootOperation: OperationKind,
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

  let activeRoot: OperationKind = 'query';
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
    activeRoot = operation.operation;
    const root = rootType(schema, activeRoot);
    if (root) walk(operation.selectionSet, root, activeRoot, []);
  }

  // Breadth first, so the first way found to a field is the shortest one.
  const found = new Set([...result.picked, ...result.addable].map(item => item.coordinate));
  for (const rootOperation of [activeRoot, ...operationKinds.filter(root => root !== activeRoot)]) {
    const root = rootType(schema, rootOperation);
    if (!root) continue;
    const seen = new Set<string>([root.name]);
    let level: { type: Composite; path: string[] }[] = [{ type: root, path: [] }];
    while (level.length > 0 && result.elsewhere.length < ELSEWHERE_SCAN) {
      const next: typeof level = [];
      for (const { type, path } of level) {
        for (const field of Object.values(type.getFields())) {
          const item = match(type, field);
          if (matches(field.name) && !found.has(item.coordinate)) {
            found.add(item.coordinate);
            result.elsewhere.push({
              ...item,
              target: { rootOperation, path: [...path, field.name] },
            });
          }
          const named = getNamedType(field.type);
          if ((isObjectType(named) || isInterfaceType(named)) && !seen.has(named.name)) {
            seen.add(named.name);
            next.push({ type: named, path: [...path, field.name] });
          }
        }
      }
      level = next;
    }
  }

  const startsFirst = <T extends Match>(list: T[]) =>
    [
      ...list.filter(item => item.name.toLowerCase().startsWith(wanted)),
      ...list.filter(item => !item.name.toLowerCase().startsWith(wanted)),
    ].slice(0, limit);

  return {
    picked: startsFirst(result.picked),
    addable: startsFirst(result.addable),
    elsewhere: startsFirst(result.elsewhere),
  };
};
