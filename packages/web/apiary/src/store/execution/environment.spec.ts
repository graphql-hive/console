import { describe, expect, it } from 'vitest';
import { parseEnvironment, withEnvironment, withEnvironmentDeep } from './environment';

describe('environment', () => {
  it('reads name=value lines and fills {{name}} where the name is known', () => {
    const values = parseEnvironment('# staging\ntoken = abc=def\n\nregion=eu\nnot a line');

    expect(values).toEqual({ token: 'abc=def', region: 'eu' });
    expect(withEnvironment('Bearer {{token}} {{ region }} {{missing}}', values)).toBe(
      'Bearer abc=def eu {{missing}}',
    );
    expect(withEnvironmentDeep({ a: ['{{region}}', 1], b: { c: '{{token}}' } }, values)).toEqual({
      a: ['eu', 1],
      b: { c: 'abc=def' },
    });
  });
});
