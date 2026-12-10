import type { SchemaChangeMapper } from '../module.graphql.mappers';
import { ChangeType } from '@graphql-inspector/core';

type InspectorChangeType = (typeof ChangeType)[keyof typeof ChangeType];

/**
 * Changes whose coordinate usage is recorded for: a field, an argument, an input field or an enum
 * value (packages/libraries/core/src/client/collect-schema-coordinates.ts). An added argument is
 * counted on its field, an added input field on its input type, an added enum value on its enum
 * type and a removed union member on the member type, which usage ingestion records for every
 * coordinate under it (`preprocessOperation`). Every change has a coordinate; for the others, usage
 * is either never recorded under it (a union or interface used only through fragments on its
 * members, a directive) or not measured on it (a removed or re-kinded type).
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

export function usageCoordinate(change: SchemaChangeMapper, coordinate: string) {
  if (isNullToRequiredArgumentChange(change) && breaksOperationsThatOmitIt(change)) {
    /**
     * It's necessary to check the parent field in this case because an argument is included in the
     * usage report's list of coordinates _only if it's in the operation_. E.g. For a schema:
     *
     * ```
     * type Query {
     *   foo(a: String): String
     * }
     * ```
     *
     * Operation `query Foo { foo(a: "b") }`
     * Reports: `Query.foo, Query.foo.a, Query.foo.a!`
     *
     * Operation: `query Foo2 { foo }`
     * Only reports: `Query.foo`.
     *
     * And so when changing an argument from nullable to non-nullable, we need to check the parent field
     * could rather than the argument count. Otherwise, the second example wouldn't trigger the change as "breaking".
     */
    return coordinate.split('.').slice(0, 2).join('.');
  }
  if (isNullToRequiredInputFieldChange(change) && breaksOperationsThatOmitIt(change)) {
    // The input type is recorded for every operation that uses one of its fields (preprocessOperation), and with
    // processVariables also for a null or absent input-object variable, which then counts as omitting the field.
    return coordinate.split('.')[0];
  }
  return coordinate;
}

function breaksOperationsThatOmitIt(change: SchemaChangeMapper) {
  return change.meta.newDefaultValue === undefined;
}

function isNullToRequiredInputFieldChange(change: SchemaChangeMapper) {
  return (
    ChangeType.InputFieldTypeChanged === (change.type as InspectorChangeType) &&
    isNullToRequired(change)
  );
}

function isNullToRequiredArgumentChange(change: SchemaChangeMapper) {
  return (
    ChangeType.FieldArgumentTypeChanged === (change.type as InspectorChangeType) &&
    isNullToRequired(change)
  );
}

function isNullToRequired(change: SchemaChangeMapper) {
  const types = argumentOrInputFieldTypes(change);
  return types !== null && !types.oldType.endsWith('!') && types.newType.endsWith('!');
}

export function argumentOrInputFieldTypes(change: SchemaChangeMapper) {
  switch (change.type as InspectorChangeType) {
    case ChangeType.InputFieldTypeChanged:
      return {
        oldType: String(change.meta.oldInputFieldType),
        newType: String(change.meta.newInputFieldType),
      };
    case ChangeType.FieldArgumentTypeChanged:
      return {
        oldType: String(change.meta.oldArgumentType),
        newType: String(change.meta.newArgumentType),
      };
    default:
      return null;
  }
}
