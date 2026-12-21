import {
  buildUnionMemberAddedMessageFromMeta,
  Change,
  ChangeType,
  CriticalityLevel,
  directiveAddedFromMeta,
  directiveArgumentAddedFromMeta,
  directiveArgumentDefaultValueChangedFromMeta,
  directiveArgumentDescriptionChangedFromMeta,
  directiveArgumentRemovedFromMeta,
  directiveArgumentTypeChangedFromMeta,
  directiveDescriptionChangedFromMeta,
  directiveLocationAddedFromMeta,
  directiveLocationRemovedFromMeta,
  directiveRemovedFromMeta,
  directiveRepeatableAddedFromMeta,
  directiveRepeatableRemovedFromMeta,
  directiveUsageArgumentAddedFromMeta,
  directiveUsageArgumentDefinitionAddedFromMeta,
  directiveUsageArgumentDefinitionRemovedFromMeta,
  directiveUsageArgumentRemovedFromMeta,
  directiveUsageEnumAddedFromMeta,
  directiveUsageEnumRemovedFromMeta,
  directiveUsageEnumValueAddedFromMeta,
  directiveUsageEnumValueRemovedFromMeta,
  directiveUsageFieldAddedFromMeta,
  directiveUsageFieldDefinitionAddedFromMeta,
  directiveUsageFieldDefinitionRemovedFromMeta,
  directiveUsageFieldRemovedFromMeta,
  directiveUsageInputFieldDefinitionAddedFromMeta,
  directiveUsageInputFieldDefinitionRemovedFromMeta,
  directiveUsageInputObjectAddedFromMeta,
  directiveUsageInputObjectRemovedFromMeta,
  directiveUsageInterfaceAddedFromMeta,
  directiveUsageInterfaceRemovedFromMeta,
  directiveUsageObjectAddedFromMeta,
  directiveUsageObjectRemovedFromMeta,
  directiveUsageScalarAddedFromMeta,
  directiveUsageScalarRemovedFromMeta,
  directiveUsageSchemaAddedFromMeta,
  directiveUsageSchemaRemovedFromMeta,
  directiveUsageUnionMemberAddedFromMeta,
  directiveUsageUnionMemberRemovedFromMeta,
  enumValueAddedFromMeta,
  enumValueDeprecationReasonAddedFromMeta,
  enumValueDeprecationReasonChangedFromMeta,
  enumValueDeprecationReasonRemovedFromMeta,
  enumValueDescriptionChangedFromMeta,
  enumValueRemovedFromMeta,
  fieldAddedFromMeta,
  fieldArgumentAddedFromMeta,
  fieldArgumentDefaultChangedFromMeta,
  fieldArgumentDeprecationAddedFromMeta,
  fieldArgumentDeprecationReasonAddedFromMeta,
  fieldArgumentDeprecationReasonChangedFromMeta,
  fieldArgumentDeprecationReasonRemovedFromMeta,
  fieldArgumentDeprecationRemovedFromMeta,
  fieldArgumentDescriptionChangedFromMeta,
  fieldArgumentRemovedFromMeta,
  fieldArgumentTypeChangedFromMeta,
  fieldDeprecationAddedFromMeta,
  fieldDeprecationReasonAddedFromMeta,
  fieldDeprecationReasonChangedFromMeta,
  fieldDeprecationReasonRemovedFromMeta,
  fieldDeprecationRemovedFromMeta,
  fieldDescriptionAddedFromMeta,
  fieldDescriptionChangedFromMeta,
  fieldDescriptionRemovedFromMeta,
  fieldRemovedFromMeta,
  fieldTypeChangedFromMeta,
  inputFieldAddedFromMeta,
  inputFieldDefaultValueChangedFromMeta,
  inputFieldDeprecationAddedFromMeta,
  inputFieldDeprecationReasonAddedFromMeta,
  inputFieldDeprecationReasonChangedFromMeta,
  inputFieldDeprecationReasonRemovedFromMeta,
  inputFieldDeprecationRemovedFromMeta,
  inputFieldDescriptionAddedFromMeta,
  inputFieldDescriptionChangedFromMeta,
  inputFieldDescriptionRemovedFromMeta,
  inputFieldRemovedFromMeta,
  inputFieldTypeChangedFromMeta,
  objectTypeInterfaceAddedFromMeta,
  objectTypeInterfaceRemovedFromMeta,
  schemaMutationTypeChangedFromMeta,
  schemaQueryTypeChangedFromMeta,
  schemaSubscriptionTypeChangedFromMeta,
  SerializableChange as SerializableChangeBase,
  typeAddedFromMeta,
  typeDescriptionAddedFromMeta,
  typeDescriptionChangedFromMeta,
  typeDescriptionRemovedFromMeta,
  typeKindChangedFromMeta,
  typeRemovedFromMeta,
  unionMemberRemovedFromMeta,
} from '@graphql-inspector/core';

export type RegistryServiceUrlChangeSerializableChange = {
  type: 'REGISTRY_SERVICE_URL_CHANGED';
  meta: {
    serviceName: string;
    serviceUrls:
      | {
          old: null;
          new: string;
        }
      | {
          old: string;
          new: string;
        }
      | {
          old: string;
          new: null;
        };
  };
};

export type SerializableChange = (
  | RegistryServiceUrlChangeSerializableChange
  | SerializableChangeBase
) & {
  isSafeBasedOnUsage: boolean;
};

export type RegistryServiceUrlChangeChange = RegistryServiceUrlChangeSerializableChange & {
  message: string;
  criticality: Change['criticality'];
  path?: string;
};

/**
 * Create the schema change from the persisted meta data.
 */
export function schemaChangeFromSerializableChange(
  change: SerializableChange,
): Change | RegistryServiceUrlChangeChange {
  switch (change.type) {
    case ChangeType.FieldArgumentDescriptionChanged:
      return fieldArgumentDescriptionChangedFromMeta(change);
    case ChangeType.FieldArgumentDefaultChanged:
      return fieldArgumentDefaultChangedFromMeta(change);
    case ChangeType.FieldArgumentTypeChanged:
      return fieldArgumentTypeChangedFromMeta(change);
    case ChangeType.FieldArgumentDeprecationAdded:
      return fieldArgumentDeprecationAddedFromMeta(change);
    case ChangeType.FieldArgumentDeprecationRemoved:
      return fieldArgumentDeprecationRemovedFromMeta(change);
    case ChangeType.FieldArgumentDeprecationReasonChanged:
      return fieldArgumentDeprecationReasonChangedFromMeta(change);
    case ChangeType.FieldArgumentDeprecationReasonAdded:
      return fieldArgumentDeprecationReasonAddedFromMeta(change);
    case ChangeType.FieldArgumentDeprecationReasonRemoved:
      return fieldArgumentDeprecationReasonRemovedFromMeta(change);
    case ChangeType.DirectiveRemoved:
      return directiveRemovedFromMeta(change);
    case ChangeType.DirectiveAdded:
      return directiveAddedFromMeta(change);
    case ChangeType.DirectiveDescriptionChanged:
      return directiveDescriptionChangedFromMeta(change);
    case ChangeType.DirectiveLocationAdded:
      return directiveLocationAddedFromMeta(change);
    case ChangeType.DirectiveLocationRemoved:
      return directiveLocationRemovedFromMeta(change);
    case ChangeType.DirectiveArgumentAdded:
      return directiveArgumentAddedFromMeta(change);
    case ChangeType.DirectiveArgumentRemoved:
      return directiveArgumentRemovedFromMeta(change);
    case ChangeType.DirectiveArgumentDescriptionChanged:
      return directiveArgumentDescriptionChangedFromMeta(change);
    case ChangeType.DirectiveArgumentDefaultValueChanged:
      return directiveArgumentDefaultValueChangedFromMeta(change);
    case ChangeType.DirectiveArgumentTypeChanged:
      return directiveArgumentTypeChangedFromMeta(change);
    case ChangeType.DirectiveUsageFieldAdded:
      return directiveUsageFieldAddedFromMeta(change);
    case ChangeType.DirectiveUsageFieldRemoved:
      return directiveUsageFieldRemovedFromMeta(change);
    case ChangeType.DirectiveUsageEnumValueAdded:
      return directiveUsageEnumValueAddedFromMeta(change);
    case ChangeType.DirectiveUsageEnumValueRemoved:
      return directiveUsageEnumValueRemovedFromMeta(change);
    case ChangeType.DirectiveUsageUnionMemberAdded:
      return directiveUsageUnionMemberAddedFromMeta(change);
    case ChangeType.DirectiveUsageUnionMemberRemoved:
      return directiveUsageUnionMemberRemovedFromMeta(change);
    case ChangeType.DirectiveUsageEnumAdded:
      return directiveUsageEnumAddedFromMeta(change);
    case ChangeType.DirectiveUsageEnumRemoved:
      return directiveUsageEnumRemovedFromMeta(change);
    case ChangeType.DirectiveUsageInputObjectAdded:
      return directiveUsageInputObjectAddedFromMeta(change);
    case ChangeType.DirectiveUsageInputObjectRemoved:
      return directiveUsageInputObjectRemovedFromMeta(change);
    case ChangeType.DirectiveUsageScalarAdded:
      return directiveUsageScalarAddedFromMeta(change);
    case ChangeType.DirectiveUsageScalarRemoved:
      return directiveUsageScalarRemovedFromMeta(change);
    case ChangeType.DirectiveUsageObjectAdded:
      return directiveUsageObjectAddedFromMeta(change);
    case ChangeType.DirectiveUsageObjectRemoved:
      return directiveUsageObjectRemovedFromMeta(change);
    case ChangeType.DirectiveUsageInterfaceAdded:
      return directiveUsageInterfaceAddedFromMeta(change);
    case ChangeType.DirectiveUsageInterfaceRemoved:
      return directiveUsageInterfaceRemovedFromMeta(change);
    case ChangeType.DirectiveUsageArgumentDefinitionAdded:
      return directiveUsageArgumentDefinitionAddedFromMeta(change);
    case ChangeType.DirectiveUsageArgumentDefinitionRemoved:
      return directiveUsageArgumentDefinitionRemovedFromMeta(change);
    case ChangeType.DirectiveUsageSchemaAdded:
      return directiveUsageSchemaAddedFromMeta(change);
    case ChangeType.DirectiveUsageSchemaRemoved:
      return directiveUsageSchemaRemovedFromMeta(change);
    case ChangeType.DirectiveUsageFieldDefinitionAdded:
      return directiveUsageFieldDefinitionAddedFromMeta(change);
    case ChangeType.DirectiveUsageFieldDefinitionRemoved:
      return directiveUsageFieldDefinitionRemovedFromMeta(change);
    case ChangeType.DirectiveUsageInputFieldDefinitionAdded:
      return directiveUsageInputFieldDefinitionAddedFromMeta(change);
    case ChangeType.DirectiveUsageInputFieldDefinitionRemoved:
      return directiveUsageInputFieldDefinitionRemovedFromMeta(change);
    case ChangeType.DirectiveUsageArgumentAdded:
      return directiveUsageArgumentAddedFromMeta(change);
    case ChangeType.DirectiveUsageArgumentRemoved:
      return directiveUsageArgumentRemovedFromMeta(change);
    case ChangeType.EnumValueRemoved:
      return enumValueRemovedFromMeta(change);
    case ChangeType.EnumValueAdded:
      return enumValueAddedFromMeta(change);
    case ChangeType.EnumValueDescriptionChanged:
      return enumValueDescriptionChangedFromMeta(change);
    case ChangeType.EnumValueDeprecationReasonChanged:
      return enumValueDeprecationReasonChangedFromMeta(change);
    case ChangeType.EnumValueDeprecationReasonAdded:
      return enumValueDeprecationReasonAddedFromMeta(change);
    case ChangeType.EnumValueDeprecationReasonRemoved:
      return enumValueDeprecationReasonRemovedFromMeta(change);
    case ChangeType.FieldRemoved:
      return fieldRemovedFromMeta(change);
    case ChangeType.FieldAdded:
      return fieldAddedFromMeta(change);
    case ChangeType.FieldDescriptionChanged:
      return fieldDescriptionChangedFromMeta(change);
    case ChangeType.FieldDescriptionAdded:
      return fieldDescriptionAddedFromMeta(change);
    case ChangeType.FieldDescriptionRemoved:
      return fieldDescriptionRemovedFromMeta(change);
    case ChangeType.FieldDeprecationAdded:
      return fieldDeprecationAddedFromMeta(change);
    case ChangeType.FieldDeprecationRemoved:
      return fieldDeprecationRemovedFromMeta(change);
    case ChangeType.FieldDeprecationReasonChanged:
      return fieldDeprecationReasonChangedFromMeta(change);
    case ChangeType.FieldDeprecationReasonAdded:
      return fieldDeprecationReasonAddedFromMeta(change);
    case ChangeType.FieldDeprecationReasonRemoved:
      return fieldDeprecationReasonRemovedFromMeta(change);
    case ChangeType.FieldTypeChanged:
      return fieldTypeChangedFromMeta(change);
    case ChangeType.FieldArgumentAdded:
      return fieldArgumentAddedFromMeta(change);
    case ChangeType.FieldArgumentRemoved:
      return fieldArgumentRemovedFromMeta(change);
    case ChangeType.InputFieldRemoved:
      return inputFieldRemovedFromMeta(change);
    case ChangeType.InputFieldAdded:
      return inputFieldAddedFromMeta(change);
    case ChangeType.InputFieldDescriptionAdded:
      return inputFieldDescriptionAddedFromMeta(change);
    case ChangeType.InputFieldDescriptionRemoved:
      return inputFieldDescriptionRemovedFromMeta(change);
    case ChangeType.InputFieldDescriptionChanged:
      return inputFieldDescriptionChangedFromMeta(change);
    case ChangeType.InputFieldDefaultValueChanged:
      return inputFieldDefaultValueChangedFromMeta(change);
    case ChangeType.InputFieldTypeChanged:
      return inputFieldTypeChangedFromMeta(change);
    case ChangeType.InputFieldDeprecationAdded:
      return inputFieldDeprecationAddedFromMeta(change);
    case ChangeType.InputFieldDeprecationRemoved:
      return inputFieldDeprecationRemovedFromMeta(change);
    case ChangeType.InputFieldDeprecationReasonChanged:
      return inputFieldDeprecationReasonChangedFromMeta(change);
    case ChangeType.InputFieldDeprecationReasonAdded:
      return inputFieldDeprecationReasonAddedFromMeta(change);
    case ChangeType.InputFieldDeprecationReasonRemoved:
      return inputFieldDeprecationReasonRemovedFromMeta(change);
    case ChangeType.ObjectTypeInterfaceAdded:
      return objectTypeInterfaceAddedFromMeta(change);
    case ChangeType.ObjectTypeInterfaceRemoved:
      return objectTypeInterfaceRemovedFromMeta(change);
    case ChangeType.SchemaQueryTypeChanged:
      return schemaQueryTypeChangedFromMeta(change);
    case ChangeType.SchemaMutationTypeChanged:
      return schemaMutationTypeChangedFromMeta(change);
    case ChangeType.SchemaSubscriptionTypeChanged:
      return schemaSubscriptionTypeChangedFromMeta(change);
    case ChangeType.TypeRemoved:
      return typeRemovedFromMeta(change);
    case ChangeType.TypeAdded:
      return typeAddedFromMeta(change);
    case ChangeType.TypeKindChanged:
      return typeKindChangedFromMeta(change);
    case ChangeType.TypeDescriptionChanged:
      return typeDescriptionChangedFromMeta(change);
    case ChangeType.TypeDescriptionRemoved:
      return typeDescriptionRemovedFromMeta(change);
    case ChangeType.TypeDescriptionAdded:
      return typeDescriptionAddedFromMeta(change);
    case ChangeType.UnionMemberRemoved:
      return unionMemberRemovedFromMeta(change);
    case ChangeType.UnionMemberAdded:
      return buildUnionMemberAddedMessageFromMeta(change);
    case ChangeType.DirectiveRepeatableAdded:
      return directiveRepeatableAddedFromMeta(change);
    case ChangeType.DirectiveRepeatableRemoved:
      return directiveRepeatableRemovedFromMeta(change);
    case 'REGISTRY_SERVICE_URL_CHANGED':
      return buildRegistryServiceURLFromMeta(change);
    default:
      throw new Error(`Unknown change type: ${(change as any).type}`);
  }
}

export function buildRegistryServiceURLFromMeta(
  change: RegistryServiceUrlChangeSerializableChange,
): RegistryServiceUrlChangeChange {
  return {
    type: 'REGISTRY_SERVICE_URL_CHANGED',
    message: change.meta.serviceUrls.new
      ? `[${change.meta.serviceName}] New service url: '${
          change.meta.serviceUrls.new
        }' (previously: '${change.meta.serviceUrls.old ?? 'none'}')`
      : `[${change.meta.serviceName}] Service url removed (previously: '${
          change.meta.serviceUrls.old ?? 'none'
        }')`,
    criticality: {
      level: CriticalityLevel.Dangerous,
      reason: 'The registry service url has changed',
    },
    meta: change.meta,
  } as const;
}
