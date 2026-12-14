import { Kind, parse, type OperationDefinitionNode } from 'graphql';
import { type OperationKind } from '../../../shared/operation-kinds';

export type DocumentOperation = {
  /** Undefined for an operation without a name. */
  name?: string;
  kind: OperationKind;
  /** Where it starts in the document. */
  offset: number;
};

const NAMED = /^\s*(?:query|mutation|subscription)\s+([_A-Za-z]\w*)/m;

/**
 * The name of the first operation in a document. While the document is being typed it often does
 * not parse, so the name is then read off the first line that starts a named operation.
 */
export const firstOperationName = (query: string): string | undefined => {
  if (!query.trim()) return undefined;
  try {
    const first = parse(query).definitions.find(
      (definition): definition is OperationDefinitionNode =>
        definition.kind === Kind.OPERATION_DEFINITION,
    );
    return first?.name?.value;
  } catch {
    return NAMED.exec(query)?.[1];
  }
};

/** The operations written in a document, in order. A document that does not parse has none. */
export const documentOperations = (query: string): DocumentOperation[] => {
  if (!query.trim()) return [];

  try {
    return parse(query)
      .definitions.filter(
        (definition): definition is OperationDefinitionNode =>
          definition.kind === Kind.OPERATION_DEFINITION,
      )
      .map(operation => ({
        name: operation.name?.value,
        kind: operation.operation,
        offset: operation.loc?.start ?? 0,
      }));
  } catch {
    return [];
  }
};
