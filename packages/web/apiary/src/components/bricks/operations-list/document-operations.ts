import { type OperationKind } from '../../../shared/operation-kinds';
import { parsedOperations } from '../../../store/execution/parsed-document';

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
  const operations = parsedOperations(query);
  return operations ? operations[0]?.name?.value : NAMED.exec(query)?.[1];
};

/** The operations written in a document, in order. A document that does not parse has none. */
export const documentOperations = (query: string): DocumentOperation[] => {
  return (parsedOperations(query) ?? []).map(operation => ({
    name: operation.name?.value,
    kind: operation.operation,
    offset: operation.loc?.start ?? 0,
  }));
};
