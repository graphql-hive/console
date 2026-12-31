import type { SegmentedControlOption } from '@graphql-hive/honeycomb-primitives';

export type OperationKind = 'query' | 'mutation' | 'subscription';

export const operationKinds: readonly OperationKind[] = ['query', 'mutation', 'subscription'];

export const isOperationKind = (value: unknown): value is OperationKind =>
  operationKinds.includes(value as OperationKind);

/** One option per root type the schema has, in query, mutation, subscription order. */
export const operationOptions = (
  roots: Partial<Record<OperationKind, unknown>>,
  labels: Record<OperationKind, string>,
): SegmentedControlOption[] =>
  operationKinds.filter(kind => roots[kind]).map(kind => ({ value: kind, label: labels[kind] }));
