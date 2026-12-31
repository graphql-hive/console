import { Kind, parse, type OperationDefinitionNode } from 'graphql';

const LIMIT = 300;
const cache = new Map<string, readonly OperationDefinitionNode[] | null>();

/**
 * The operations written in a document, or `undefined` when it does not parse. Parsed once per
 * text and kept, so everything that reads the open document shares one parse per keystroke, and
 * the saved operations and recent runs are not parsed again on every render. The nodes are
 * shared: read them, never change them.
 */
export const parsedOperations = (query: string): readonly OperationDefinitionNode[] | undefined => {
  const kept = cache.get(query);
  if (kept !== undefined) return kept ?? undefined;

  let operations: readonly OperationDefinitionNode[] | null;
  try {
    operations = query.trim()
      ? parse(query).definitions.filter(
          (definition): definition is OperationDefinitionNode =>
            definition.kind === Kind.OPERATION_DEFINITION,
        )
      : [];
  } catch {
    operations = null;
  }

  // The oldest text goes first: a Map keeps the order its keys were added in.
  if (cache.size >= LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(query, operations);
  return operations ?? undefined;
};
