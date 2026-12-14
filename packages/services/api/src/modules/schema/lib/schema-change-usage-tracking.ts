import type { SchemaChangeMapper } from '../module.graphql.mappers';
import { ChangeType } from '@graphql-inspector/core';

type InspectorChangeType = (typeof ChangeType)[keyof typeof ChangeType];

/**
 * Changes whose coordinate usage is recorded for: a field, an argument, an input field or an enum
 * value (packages/libraries/core/src/client/collect-schema-coordinates.ts). An added argument is
 * counted on its field, an added input field on its input type and a removed union member on the
 * member type, which usage ingestion records for every coordinate under it (`preprocessOperation`).
 * Every change has a coordinate; for the others, usage is either never recorded under it (a union
 * or interface used only through fragments on its members, a directive) or not measured on it (a
 * removed or re-kinded type).
 */
const TRACKED = new Set<InspectorChangeType>([
  ChangeType.FieldRemoved,
  ChangeType.FieldTypeChanged,
  ChangeType.FieldArgumentAdded,
  ChangeType.FieldArgumentRemoved,
  ChangeType.FieldArgumentTypeChanged,
  ChangeType.InputFieldAdded,
  ChangeType.InputFieldRemoved,
  ChangeType.InputFieldTypeChanged,
  ChangeType.EnumValueRemoved,
  ChangeType.UnionMemberRemoved,
]);

/**
 * Whether a change's "safe based on usage" can be trusted. Directives are never recorded, a union
 * or interface only when an operation selects on it directly, not through fragments on its members,
 * and a change to a type is not measured on the type. Only meaningful for breaking changes and for
 * dangerous changes the target fails on.
 */
export function isSchemaChangeUsageTracked(
  change: Pick<SchemaChangeMapper, 'type' | 'path' | 'breakingChangeSchemaCoordinate'>,
): boolean {
  if ((change.breakingChangeSchemaCoordinate ?? change.path) == null) {
    return false;
  }
  return TRACKED.has(change.type as InspectorChangeType);
}
