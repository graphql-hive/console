import { buildSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { setAt } from '../../../store/execution/variable-values';
import { operationVariables, textValue, type VariableShape } from './variable-fields';

const schema = buildSchema(`
  input ItemInput { upc: ID!, quantity: Int = 1 }
  input OrderInput { cartId: ID!, items: [ItemInput!]! }
  type Query { product(upc: ID!, reviews: Int): String, order(order: OrderInput!): String }
`);

const read = (query: string, operationName?: string) => {
  const result = operationVariables({ query, operationName, schema });
  if (!result.ok) throw new Error(result.message);
  return result.variables;
};

describe('operationVariables', () => {
  it('reads the variables of the named operation with their types and defaults', () => {
    const variables = read(
      'query A($x: ID) { __typename } query B($upc: ID!, $reviews: Int = 3) { __typename }',
      'B',
    );

    expect(variables.map(variable => [variable.name, variable.shape.typeLabel])).toEqual([
      ['upc', 'ID!'],
      ['reviews', 'Int'],
    ]);
    expect(variables[0]?.shape.required).toBe(true);
    expect(variables[1]).toMatchObject({ defaultLabel: '3', shape: { reads: 'number' } });
  });

  it('opens an input object into its fields and a list into its items', () => {
    const [order] = read('query ($order: OrderInput!) { __typename }');
    const fields =
      (order?.shape as Extract<VariableShape, { kind: 'object' }> | undefined)?.fields() ?? [];
    const items = fields[1]?.shape as Extract<VariableShape, { kind: 'list' }>;

    expect(fields.map(field => field.name)).toEqual(['cartId', 'items']);
    expect(items.item()).toMatchObject({ kind: 'object', typeLabel: 'ItemInput!' });
  });

  it('says when the operation cannot be read', () => {
    expect(operationVariables({ query: 'query (' }).ok).toBe(false);
  });
});

describe('variable values', () => {
  it('reads typed text by the type of the scalar', () => {
    expect(textValue('2', 'number')).toBe(2);
    expect(textValue('two', 'number')).toBe('two');
    expect(textValue('true', 'boolean')).toBe(true);
    expect(textValue('2', 'text')).toBe('2');
    expect(textValue('{"a":1}', 'json')).toEqual({ a: 1 });
    expect(textValue('', 'text')).toBeUndefined();
  });

  it('sets and clears a value deep in the variables', () => {
    const set = setAt({ keep: 1 }, ['order', 'items', 0, 'upc'], 'top-1');
    expect(set).toEqual({ keep: 1, order: { items: [{ upc: 'top-1' }] } });
    expect(setAt(set, ['keep'], undefined)).toEqual({ order: { items: [{ upc: 'top-1' }] } });
  });

  it('gives an enum and a Boolean the values they can take', () => {
    const picked = operationVariables({
      query: 'query ($sort: Sort, $inStock: Boolean!) { ok }',
      schema: buildSchema('enum Sort { NEWEST, PRICE_UP } type Query { ok: Boolean }'),
    });

    expect(picked.ok && picked.variables.map(variable => variable.shape)).toMatchObject([
      { kind: 'scalar', required: false, options: ['NEWEST', 'PRICE_UP'] },
      { kind: 'scalar', required: true, options: [true, false] },
    ]);
  });
});
