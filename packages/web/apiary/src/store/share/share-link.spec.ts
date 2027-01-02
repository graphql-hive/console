import { describe, expect, it } from 'vitest';
import { decodeSharedOperation, encodeSharedOperation } from './share-link';

const operation = {
  query: 'query Product($upc: ID!) { product(upc: $upc) { name } }',
  variables: '{ "upc": "top-1" }',
  extensions: '',
  headers: [
    { name: 'authorization', value: 'Bearer {{token}}', enabled: true },
    { name: '', value: '', enabled: true },
  ],
  title: 'Product page',
};

describe('share links', () => {
  it('round-trips an operation, with headers only when allowed and empty fields left out', async () => {
    expect(await decodeSharedOperation(await encodeSharedOperation(operation))).toEqual({
      query: operation.query,
      variables: operation.variables,
      title: operation.title,
    });
    expect(
      await decodeSharedOperation(await encodeSharedOperation(operation, { headers: true })),
    ).toEqual({
      query: operation.query,
      variables: operation.variables,
      title: operation.title,
      headers: [{ name: 'authorization', value: 'Bearer {{token}}', enabled: true }],
    });
  });

  it('gives undefined for anything that is not a link it wrote', async () => {
    const link = await encodeSharedOperation(operation);
    const wrongTypes = await encodeSharedOperation({ query: 1 as unknown as string });

    expect(await decodeSharedOperation('')).toBeUndefined();
    expect(await decodeSharedOperation('1.not base64!')).toBeUndefined();
    expect(await decodeSharedOperation('1.AAAA')).toBeUndefined();
    expect(await decodeSharedOperation(`2.${link.slice(2)}`)).toBeUndefined();
    expect(await decodeSharedOperation(wrongTypes)).toBeUndefined();
  });

  it('stops inflating a link that would fill the page', async () => {
    const huge = await encodeSharedOperation({ query: 'a'.repeat(2 * 1024 * 1024) });
    expect(await decodeSharedOperation(huge)).toBeUndefined();
  });
});
