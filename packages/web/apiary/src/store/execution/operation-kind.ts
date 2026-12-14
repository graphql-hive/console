import { Kind, parse, type OperationTypeNode } from 'graphql';

/** Whether the operation a run would send is a query, a mutation or a subscription. */
export const operationKind = (
  query: string,
  operationName: string | undefined,
): `${OperationTypeNode}` | undefined => {
  try {
    const operations = parse(query).definitions.filter(
      definition => definition.kind === Kind.OPERATION_DEFINITION,
    );
    const operation =
      operations.find(candidate => candidate.name?.value === operationName) ?? operations[0];
    return operation?.operation;
  } catch {
    return undefined;
  }
};
