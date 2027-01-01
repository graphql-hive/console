import {
  Kind,
  parse,
  visit,
  type DocumentNode,
  type FragmentDefinitionNode,
  type OperationDefinitionNode,
} from 'graphql';
import { parsedOperations } from './parsed-document';

/** The operation containing the cursor, else the last starting before it, else the first. */
export const activeOperationIndex = (
  operations: readonly OperationDefinitionNode[],
  cursor: number,
): number => {
  const containing = operations.findIndex(
    o => o.loc && cursor >= o.loc.start && cursor <= o.loc.end,
  );
  if (containing !== -1) return containing;
  let before = -1;
  for (let i = 0; i < operations.length; i++) {
    const loc = operations[i]?.loc;
    if (loc && loc.start <= cursor) before = i;
  }
  return before === -1 ? 0 : before;
};

/**
 * The operation a run would send: the named one, or the one the cursor is in when no name is
 * given or the name is not in the document.
 */
export const activeOperation = (
  query: string,
  operationName: string | undefined,
  cursor = 0,
): OperationDefinitionNode | undefined => {
  const operations = parsedOperations(query);
  if (!operations || operations.length === 0) return undefined;
  const named =
    operationName === undefined
      ? undefined
      : operations.find(candidate => candidate.name?.value === operationName);
  return named ?? operations[activeOperationIndex(operations, cursor)];
};

const fragmentsUsedBy = (
  operation: OperationDefinitionNode,
  document: DocumentNode,
): FragmentDefinitionNode[] => {
  const all = new Map<string, FragmentDefinitionNode>();
  for (const definition of document.definitions) {
    if (definition.kind === Kind.FRAGMENT_DEFINITION) all.set(definition.name.value, definition);
  }
  const used = new Set<FragmentDefinitionNode>();
  const follow = (node: OperationDefinitionNode | FragmentDefinitionNode) =>
    visit(node, {
      FragmentSpread: spread => {
        const fragment = all.get(spread.name.value);
        if (!fragment || used.has(fragment)) return;
        used.add(fragment);
        follow(fragment);
      },
    });
  follow(operation);
  return document.definitions.filter(
    (definition): definition is FragmentDefinitionNode =>
      definition.kind === Kind.FRAGMENT_DEFINITION && used.has(definition),
  );
};

/**
 * The text and name a run sends. A server cannot pick an anonymous operation out of a document
 * that holds others, so that one goes alone, with the fragments it uses.
 */
export const sentOperation = ({
  query,
  operationName,
  cursor,
}: {
  query: string;
  operationName: string | undefined;
  cursor: number;
}): { query: string; operationName: string | undefined } => {
  const operations = parsedOperations(query);
  const active = activeOperation(query, operationName, cursor);
  if (!operations || !active) return { query, operationName };
  if (active.name || operations.length < 2 || !active.loc) {
    return { query, operationName: active.name?.value };
  }

  const source = (node: { loc?: { start: number; end: number } }) =>
    node.loc ? query.slice(node.loc.start, node.loc.end) : '';
  return {
    query: [active, ...fragmentsUsedBy(active, parse(query))].map(source).join('\n\n'),
    operationName: undefined,
  };
};
