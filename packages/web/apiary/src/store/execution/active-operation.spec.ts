import { expect, it } from 'vitest';
import { activeOperation, sentOperation } from './active-operation';

const named = 'query First { a }';
const anonymous = '{ b ...Bits }';
const fragments = 'fragment Bits on Query { c ...More }\n\nfragment More on Query { d }';
const unused = 'fragment Unused on Query { e }';

it('sends the whole document and the name when the cursor is in a named operation', () => {
  const query = `${named}\n\n${anonymous}\n\n${fragments}`;
  expect(sentOperation({ query, operationName: undefined, cursor: 3 })).toEqual({
    query,
    operationName: 'First',
  });
});

it('sends an anonymous operation alone, with the fragments it uses, when others are there', () => {
  const query = `${named}\n\n${anonymous}\n\n${unused}\n\n${fragments}`;
  expect(sentOperation({ query, operationName: undefined, cursor: query.indexOf('b') })).toEqual({
    query: `${anonymous}\n\n${fragments}`,
    operationName: undefined,
  });
});

it('picks between two anonymous operations by the cursor', () => {
  const query = '{ a }\n\nmutation { b }';
  expect(activeOperation(query, undefined, 2)?.operation).toBe('query');
  expect(activeOperation(query, undefined, query.length - 2)?.operation).toBe('mutation');
  expect(sentOperation({ query, operationName: undefined, cursor: query.length - 2 }).query).toBe(
    'mutation { b }',
  );
});

it('leaves a document with one operation, or one that does not parse, as written', () => {
  expect(sentOperation({ query: '{ a }', operationName: undefined, cursor: 0 }).query).toBe(
    '{ a }',
  );
  expect(sentOperation({ query: '{ a', operationName: undefined, cursor: 0 }).query).toBe('{ a');
});
