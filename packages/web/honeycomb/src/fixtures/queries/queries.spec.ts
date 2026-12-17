import { Kind, type DocumentNode } from 'graphql';
import { createNectar } from '@graphql-hive/nectar';
import { variablesFor } from '@graphql-hive/nectar/testing';

const modules = import.meta.glob<Record<string, unknown>>('./*.ts', { eager: true });

const isDocument = (value: unknown): value is DocumentNode =>
  typeof value === 'object' && value !== null && (value as DocumentNode).kind === Kind.DOCUMENT;

const documents = Object.entries(modules)
  .filter(([file]) => !file.endsWith('.spec.ts'))
  .flatMap(([file, exported]) =>
    Object.entries(exported)
      .filter((entry): entry is [string, DocumentNode] => isDocument(entry[1]))
      .map(([name, document]) => [`${file.slice(2)} ${name}`, document] as const),
  );

/**
 * Fields a preview reads that nectar only answers with a placeholder, as `Type.field`, each with
 * why that is fine for now. Empty is the goal: add the answer to nectar instead of a line here.
 */
const allowed: Record<string, string> = {};

test('finds the queries', () => {
  expect(documents.length).toBeGreaterThan(0);
});

test.each(documents)('%s reads nothing nectar makes up', (_, document) => {
  // A nectar of its own, so one operation's placeholders and changes don't reach the next.
  const nectar = createNectar();
  const answer = nectar.request(document, variablesFor(document));

  const mutation = document.definitions.some(
    definition =>
      definition.kind === Kind.OPERATION_DEFINITION && definition.operation === 'mutation',
  );

  return answer.then(({ errors }) => {
    // A mutation with made-up variables may be refused, as the API would refuse it.
    if (!mutation) {
      expect(errors).toBeUndefined();
    }
    expect(nectar.placeholders().filter(field => !(field in allowed))).toEqual([]);
  });
});
