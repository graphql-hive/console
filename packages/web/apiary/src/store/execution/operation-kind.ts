import type { OperationTypeNode } from 'graphql';
import { parsedOperations } from './parsed-document';

/** Whether the operation a run would send is a query, a mutation or a subscription. */
export const operationKind = (
  query: string,
  operationName: string | undefined,
): `${OperationTypeNode}` | undefined => {
  const operations = parsedOperations(query);
  const operation =
    operations?.find(candidate => candidate.name?.value === operationName) ?? operations?.[0];
  return operation?.operation;
};
