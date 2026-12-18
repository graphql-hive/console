import type { SchemaChangeMapper } from '../module.graphql.mappers';
import { Kind, parseType, type TypeNode } from 'graphql';
import { ChangeType, TypeOfChangeType } from '@graphql-inspector/core';
import type { SchemaChangeType } from '@hive/storage';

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
  ChangeType.TypeKindChanged,
  ChangeType.TypeRemoved,
]);

/**
 * Whether a change's "safe based on usage" can be trusted. Directives are never recorded, a union
 * or interface only when an operation selects on it directly, not through fragments on its members,
 * a scalar only in input positions, never as a field's type, and an object type dropping an
 * interface is measured on the object type, which the operations it breaks (a fragment on the
 * interface inside its selection) never record. A removed union, interface or scalar can read "No
 * usage" for the same reason, but stays tracked: every field, argument and input field that
 * referenced it changes in the same diff and carries the usage. Only meaningful for breaking
 * changes and for dangerous changes the target fails on.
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
      change.meta.oldTypeKind === Kind.INTERFACE_TYPE_DEFINITION ||
      change.meta.oldTypeKind === Kind.SCALAR_TYPE_DEFINITION)
  ) {
    return false;
  }
  return TRACKED.has(change.type as InspectorChangeType);
}

export function usageCoordinate(change: SchemaChangeType, coordinate: string) {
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

export function requiresAdvancedNullabilityCheck(change: SchemaChangeType) {
  const types = argumentOrInputFieldTypes(change);
  if (!types?.oldType || !types.newType) {
    return false;
  }
  const oldType = parseType(types.oldType);
  const newType = parseType(types.newType);
  return (
    newType.kind === Kind.NON_NULL_TYPE &&
    oldType.kind !== Kind.NON_NULL_TYPE &&
    acceptsEveryValueOf(oldType, newType.type)
  );
}

function acceptsEveryValueOf(from: TypeNode, to: TypeNode): boolean {
  if (to.kind === Kind.NON_NULL_TYPE) {
    return from.kind === Kind.NON_NULL_TYPE && acceptsEveryValueOf(from.type, to.type);
  }
  if (from.kind === Kind.NON_NULL_TYPE) {
    return acceptsEveryValueOf(from.type, to);
  }
  if (from.kind === Kind.LIST_TYPE) {
    return to.kind === Kind.LIST_TYPE && acceptsEveryValueOf(from.type, to.type);
  }
  return to.kind === Kind.NAMED_TYPE && from.name.value === to.name.value;
}

function breaksOperationsThatOmitIt(change: SchemaChangeType) {
  return change.meta.newDefaultValue === undefined;
}

function isNullToRequiredInputFieldChange(change: SchemaChangeType) {
  return (
    ChangeType.InputFieldTypeChanged === (change.type as TypeOfChangeType) &&
    isNullToRequired(change)
  );
}

function isNullToRequiredArgumentChange(change: SchemaChangeType) {
  return (
    ChangeType.FieldArgumentTypeChanged === (change.type as TypeOfChangeType) &&
    isNullToRequired(change)
  );
}

function isNullToRequired(change: SchemaChangeType) {
  const types = argumentOrInputFieldTypes(change);
  return types !== null && !types.oldType.endsWith('!') && types.newType.endsWith('!');
}

function argumentOrInputFieldTypes(change: SchemaChangeType) {
  switch (change.type as TypeOfChangeType) {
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
