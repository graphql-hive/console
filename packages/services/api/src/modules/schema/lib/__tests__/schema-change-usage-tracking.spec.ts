import { ChangeType } from '@graphql-inspector/core';
import { isSchemaChangeUsageTracked } from '../schema-change-usage-tracking.js';

function change(type: string, path: string | null, breakingChangeSchemaCoordinate = path) {
  return { type, path, breakingChangeSchemaCoordinate };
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
  ])('tracks %s, whose coordinate the collector records', (type, path) => {
    expect(isSchemaChangeUsageTracked(change(type, path))).toBe(true);
  });

  it.each([
    // Recorded (ingestion adds a type for every coordinate under it), but not measured on the type.
    [ChangeType.TypeRemoved, 'Currency', 'Currency'],
    // The name stays, so no field change carries its usage.
    [ChangeType.TypeKindChanged, 'Status', 'Status'],
    // Fragment type conditions are not collected.
    [ChangeType.ObjectTypeInterfaceRemoved, 'Dog', 'Dog'],
    // Directives are not collected, even mid-path.
    [ChangeType.DirectiveRemoved, '@cacheControl', '@cacheControl'],
    [ChangeType.DirectiveUsageInputObjectAdded, 'ProductFilter.@oneOf', 'ProductFilter.@oneOf'],
  ])('does not track %s', (type, path, coordinate) => {
    expect(isSchemaChangeUsageTracked(change(type, path, coordinate))).toBe(false);
  });

  it.each([
    [ChangeType.FieldArgumentAdded, 'Query.products.region', 'Query.products'],
    [ChangeType.InputFieldAdded, 'ProductFilter.region', 'ProductFilter'],
    [ChangeType.UnionMemberRemoved, 'SearchResult', 'Video'],
  ])('tracks %s through another coordinate usage is recorded for', (type, path, coordinate) => {
    expect(isSchemaChangeUsageTracked(change(type, path, coordinate))).toBe(true);
  });

  it('does not track a change without a coordinate, like a new query root type', () => {
    expect(isSchemaChangeUsageTracked(change(ChangeType.SchemaQueryTypeChanged, null))).toBe(false);
  });
});
