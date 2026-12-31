import { expect, it } from 'vitest';
import { operationKind } from './operation-kind';

const document = 'query First { a } subscription Second { b }';

it('is the kind of the named operation, or of the first when the name is not there', () => {
  expect(operationKind(document, 'Second')).toBe('subscription');
  expect(operationKind(document, undefined)).toBe('query');
  expect(operationKind(document, 'Missing')).toBe('query');
});

it('is nothing for a document that does not parse or holds no operation', () => {
  expect(operationKind('query {', undefined)).toBeUndefined();
  expect(operationKind('fragment F on Query { a }', undefined)).toBeUndefined();
});
