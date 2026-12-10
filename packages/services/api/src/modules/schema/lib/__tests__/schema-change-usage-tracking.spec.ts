import { Kind } from 'graphql';
import { ChangeType } from '@graphql-inspector/core';
import { isSchemaChangeUsageTracked } from '../schema-change-usage-tracking.js';

function change(
  type: string,
  path: string | null,
  breakingChangeSchemaCoordinate = path,
  meta: Record<string, string> = {},
) {
  return { type, path, breakingChangeSchemaCoordinate, meta };
}

describe('isSchemaChangeUsageTracked', () => {
  it.each([
    [ChangeType.FieldRemoved, 'Query.products'],
    [ChangeType.FieldTypeChanged, 'ConversionRate.fromCurrency'],
    [ChangeType.FieldArgumentRemoved, 'Query.products.first'],
    [ChangeType.FieldArgumentTypeChanged, 'Query.products.first'],
    [ChangeType.InputFieldRemoved, 'ProductFilter.name'],
    [ChangeType.InputFieldTypeChanged, 'ProductFilter.name'],
    [ChangeType.EnumValueRemoved, 'Status.PENDING'],
    [ChangeType.UnionMemberRemoved, 'SearchResult'],
    [ChangeType.TypeRemoved, 'Currency'],
    [ChangeType.ObjectTypeInterfaceRemoved, 'Dog'],
  ])('tracks %s, whose coordinate usage is recorded for', (type, path) => {
    expect(isSchemaChangeUsageTracked(change(type, path))).toBe(true);
  });

  it.each([
    // Directives are not collected, even mid-path.
    [ChangeType.DirectiveRemoved, '@cacheControl', '@cacheControl'],
    [ChangeType.DirectiveUsageInputObjectAdded, 'ProductFilter.@oneOf', 'ProductFilter.@oneOf'],
  ])('does not track %s', (type, path, coordinate) => {
    expect(isSchemaChangeUsageTracked(change(type, path, coordinate))).toBe(false);
  });

  it.each([
    [ChangeType.FieldArgumentAdded, 'Query.products.region', 'Query.products'],
    [ChangeType.InputFieldAdded, 'ProductFilter.region', 'ProductFilter'],
  ])(
    'tracks %s through its parent coordinate, which the collector records',
    (type, path, coordinate) => {
      expect(isSchemaChangeUsageTracked(change(type, path, coordinate))).toBe(true);
    },
  );

  it('tracks TypeKindChanged unless the type was a union or interface', () => {
    const kindChange = (oldTypeKind: string) =>
      change(ChangeType.TypeKindChanged, 'Status', 'Status', { oldTypeKind });
    expect(isSchemaChangeUsageTracked(kindChange(Kind.ENUM_TYPE_DEFINITION))).toBe(true);
    expect(isSchemaChangeUsageTracked(kindChange(Kind.UNION_TYPE_DEFINITION))).toBe(false);
  });

  it('does not track a change without a coordinate, like a new query root type', () => {
    expect(isSchemaChangeUsageTracked(change(ChangeType.SchemaQueryTypeChanged, null))).toBe(false);
  });
});
