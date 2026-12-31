import { existsSync, readFileSync } from 'node:fs';
import { buildSchema, isObjectType, Kind, parse } from 'graphql';
import { extensions } from './extensions.graphql';

// Codegen merges the API's schema with the extensions, and a field or a type both of them define
// in the same shape merges without a word. So the day the API ships one, this is what says so.
test('nothing the extensions add is in the API already', () => {
  // The API's own schema, written by codegen (`pnpm graphql:generate`) beside nectar's.
  const path = new URL('../../../../../schema.graphql', import.meta.url);
  expect(existsSync(path), 'run codegen to write the API schema').toBe(true);
  const api = buildSchema(readFileSync(path, 'utf8'), { assumeValidSDL: true });
  const shipped: string[] = [];

  for (const definition of parse(extensions).definitions) {
    if (definition.kind === Kind.OBJECT_TYPE_EXTENSION) {
      const type = api.getType(definition.name.value);
      const fields = isObjectType(type) ? type.getFields() : {};
      for (const field of definition.fields ?? []) {
        if (field.name.value in fields) {
          shipped.push(`${definition.name.value}.${field.name.value}`);
        }
      }
    } else if (
      'name' in definition &&
      definition.name &&
      definition.kind !== Kind.DIRECTIVE_DEFINITION
    ) {
      if (api.getType(definition.name.value)) {
        shipped.push(definition.name.value);
      }
    }
  }

  expect(shipped, 'delete these from extensions.graphql.ts and features.ts').toEqual([]);
});
