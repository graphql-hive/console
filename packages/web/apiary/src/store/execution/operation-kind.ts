import type { OperationTypeNode } from 'graphql';
import { activeOperation } from './active-operation';

/** Whether the operation a run would send is a query, a mutation or a subscription. */
export const operationKind = (
  query: string,
  operationName: string | undefined,
  cursor = 0,
): `${OperationTypeNode}` | undefined => activeOperation(query, operationName, cursor)?.operation;
