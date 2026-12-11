import type { SchemaChangeMapper } from '../module.graphql.mappers';
import { Kind } from 'graphql';
import { ChangeType } from '@graphql-inspector/core';

type InspectorChangeType = (typeof ChangeType)[keyof typeof ChangeType];

/**
 * Changes whose coordinate usage is recorded for: a field, an argument, an input field or an enum
 * value (packages/libraries/core/src/client/collect-schema-coordinates.ts), or a type, which usage
 * ingestion adds for every coordinate under it (`preprocessOperation`). An added argument is counted
 * on its field, an added input field on its input type, an added enum value on its enum type and a
 * removed union member on the member type. Every change has a coordinate; for the others, usage is
 * never recorded under it.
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
  ChangeType.EnumValueAdded,
  ChangeType.EnumValueRemoved,
  ChangeType.UnionMemberRemoved,
  ChangeType.ObjectTypeInterfaceRemoved,
  ChangeType.TypeKindChanged,
  ChangeType.TypeRemoved,
]);

/**
 * Whether a change's "safe based on usage" can be trusted. Directives are never recorded, and a union
 * or interface only when an operation selects on it directly, not through fragments on its members.
 * Only meaningful for breaking changes and for dangerous changes the target fails on.
 */
export function isSchemaChangeUsageTracked(
  change: Pick<SchemaChangeMapper, 'type' | 'path' | 'breakingChangeSchemaCoordinate' | 'meta'>,
): boolean {
  if ((change.breakingChangeSchemaCoordinate ?? change.path) == null) {
    return false;
  }
  if (
    change.type === ChangeType.TypeKindChanged &&
    (change.meta.oldTypeKind === Kind.UNION_TYPE_DEFINITION ||
      change.meta.oldTypeKind === Kind.INTERFACE_TYPE_DEFINITION)
  ) {
    return false;
  }
  return TRACKED.has(change.type as InspectorChangeType);
}
