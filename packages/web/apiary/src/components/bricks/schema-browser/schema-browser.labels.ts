import { plural } from '../../../labels/format';

export type SchemaBrowserLabels = {
  noSchema: string;
  /** The first crumb of the path, and the heading when no type is open. */
  root: string;
  path: string;
  /** What the root is, beside its heading, where a type shows its kind. */
  rootKind: string;
  rootDescription: string;
  rootTypesHeading: string;
  rootTypes: (count: number) => string;
  fields: (count: number) => string;
  returns: (type: string) => string;
  add: (name: string) => string;
  browse: (name: string, type: string) => string;
  /** A root type's description when the schema gives none. */
  queryDescription: string;
  mutationDescription: string;
  subscriptionDescription: string;
  /** The heading over a type's entries. */
  fieldsHeading: string;
  valuesHeading: string;
  possibleTypesHeading: string;
};

export const defaultSchemaBrowserLabels: SchemaBrowserLabels = {
  noSchema: 'No schema loaded.',
  root: 'Root',
  path: 'Schema path',
  rootKind: 'schema',
  rootDescription: 'Where every operation starts. Pick a root type to see its fields.',
  rootTypesHeading: 'Root types',
  rootTypes: count => plural(count, 'root type'),
  fields: count => plural(count, 'field'),
  returns: type => `returns ${type}`,
  add: name => `Add ${name}`,
  browse: (name, type) => `Browse ${name}, ${type}`,
  queryDescription: 'Read data.',
  mutationDescription: 'Change data.',
  subscriptionDescription: 'Get events as they happen.',
  fieldsHeading: 'Fields',
  valuesHeading: 'Values',
  possibleTypesHeading: 'Possible types',
};
