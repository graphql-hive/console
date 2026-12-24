import * as graphql from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import {
  documentOperations,
  firstOperationName,
} from '../../components/bricks/operations-list/document-operations';
import { computePresentPaths } from '../../components/bricks/schema-tree/utils/present-paths';
import { operationVariables } from '../../components/bricks/variables-form/variable-fields';
import { operationKind } from './operation-kind';

vi.mock('graphql', async original => {
  const actual = await original<typeof graphql>();
  return { ...actual, parse: vi.fn(actual.parse) };
});

describe('parsedOperations', () => {
  it('parses a document once for everything that reads it', () => {
    const query = 'query productPage($upc: ID!) { product(upc: $upc) { name } }';

    expect(operationKind(query, undefined)).toBe('query');
    expect(firstOperationName(query)).toBe('productPage');
    expect(documentOperations(query)).toHaveLength(1);
    expect(operationVariables({ query }).ok).toBe(true);
    const paths = computePresentPaths(query, 0);
    // A caret that moves inside the operation gets the same paths back.
    expect(computePresentPaths(query, 12)).toBe(paths);

    expect(vi.mocked(graphql.parse)).toHaveBeenCalledTimes(1);
  });
});
